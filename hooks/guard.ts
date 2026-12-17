import type { EngineInterface, On } from 'claude-code'

import { readAppSettingsStrict } from './appSettings'
import { labelOf } from './overview'
import { NOTICE_MARK, readRemoteState, sendToRemote } from './remote'
import { isScheduledTurn } from './runs'

// 앱 설정의 차단 목록(permission.disallowedTools)을 예약 실행 턴에서만 적용한다.
// 사용자가 직접 하는 작업에는 관여하지 않는다 | 예전처럼 --disallowedTools 로 넘기면 그 세션에 옵션이 남아 일반 작업까지 막혔다.

const RULE = /^(?:Bash|PowerShell)\((.*)\)$/   // "Bash(git push*)" → git push*
const PUSH = /^git\s+push\b/

// 명령을 && · || · ; · | · & · $( · ` · 줄바꿈으로 나눈 조각들   "cd a && git push" 도 걸리게
// 줄 끝의 \ 나 ` 로 이은 명령은 한 줄로 붙인다
const segmentsOf = (command: string) => command.replace(/[\\`]\r?\n/g, ' ').split(/&&|\|\||\$\(|[;|&`\r\n]/).map(s => s.trim()).filter(s => s !== '')

const TOKEN = /(?:"[^"]*"|'[^']*'|[^\s"'])+/g
const ASSIGN = /^(?:\$env:)?\w+=/                                        // VAR=1 git push
const KEYWORD = /^(?:if|then|elif|else|while|until|do|time|!|&)$/       // then git push
const WRAPPER = /^(?:sudo|doas|env|command|exec|nohup|builtin|timeout|nice|ionice|stdbuf|setsid|xargs|watch|start|start-process|npx)$/   // 뒤의 명령을 실행하는 것
const WRAPPER_ARGS = 8                                                  // 감싸는 명령의 옵션과 값으로 보는 최대 토큰 수   timeout -k 5 60 git push
const PACKAGE_MANAGER = /^(?:npm|pnpm|yarn)$/
const SHELL = /^(?:bash|sh|zsh|dash|pwsh|powershell|cmd)$/              // bash -c "git push"
const SHELL_COMMAND = /^(?:-\w*c|-command|\/c)$/i
const GIT_VALUE_OPTION = /^(?:-C|-c|--git-dir|--work-tree|--namespace|--exec-path|--super-prefix|--config-env)$/   // 값이 다음 토큰에 오는 git 전역 옵션
const REMOVE = /^(?:remove-item|rm|ri|del|erase|rd|rmdir)$/i
const unquote = (t: string) => t.replace(/^(["'])([\s\S]*)\1$/, '$2')

// 같은 일을 하는 다른 표기를 규칙이 쓰는 표기로 맞춘 것들   "git -C a push" → "git push", "rm -fr a" → "rm -rf a"
// 실수로 실행하는 것을 막는 장치이지 샌드박스가 아니다: 스크립트 파일이나 변수에 숨긴 명령까지는 보지 않는다
export function normalized(segment: string, depth = 0): string[] {
  let tokens: string[] = segment.replace(/^[\s({!]+/, '').replace(/[\s)}]+$/, '').match(TOKEN) ?? []
  while (tokens[0] !== undefined && (ASSIGN.test(tokens[0]) || KEYWORD.test(tokens[0]))) tokens = tokens.slice(1)
  const [first, ...rest] = tokens
  if (first === undefined) return []
  const name = (unquote(first).split(/[\\/]/).pop() ?? '').replace(/\.(?:exe|cmd)$/i, '')
  const args = rest.map(unquote)
  // 감싸는 명령은 옵션이 값을 받는지 알 수 없으므로, 뒤의 어느 토큰부터 명령이 시작해도 걸리게 모두 본다
  if (WRAPPER.test(name.toLowerCase()) && depth < 2) return rest.slice(0, WRAPPER_ARGS).flatMap((_, i) => normalized(rest.slice(i).join(' '), depth + 1))
  if (name === 'find' && depth < 2) {
    const at = args.findIndex(a => /^-(?:exec|execdir|ok|okdir)$/.test(a))
    if (at >= 0) return normalized(rest.slice(at + 1).join(' '), depth + 1)
  }
  if (PACKAGE_MANAGER.test(name.toLowerCase()) && args[0]?.startsWith('-') === true) {
    return args.slice(0, WRAPPER_ARGS).flatMap((a, i) => (a.startsWith('-') ? [] : [[name, ...args.slice(i)].join(' ')]))
  }
  if (SHELL.test(name.toLowerCase())) {
    const at = args.findIndex(a => SHELL_COMMAND.test(a))
    if (at >= 0 && depth < 2) return segmentsOf(args.slice(at + 1).join(' ')).flatMap(s => normalized(s, depth + 1))
  }
  if (name.toLowerCase() === 'git') {
    let i = 0
    while (args[i]?.startsWith('-') === true) i += GIT_VALUE_OPTION.test(args[i] ?? '') ? 2 : 1
    const [verb = '', ...tail] = args.slice(i)
    const out = [['git', verb, ...tail].join(' ')]
    if (verb === 'reset' && tail.includes('--hard')) out.push(['git reset --hard', ...tail.filter(t => t !== '--hard')].join(' '))
    return out
  }
  if (REMOVE.test(name)) {
    const flags = args.filter(a => a.startsWith('-'))
    const isShort = (f: string, c: RegExp) => /^-[a-z]{1,4}$/i.test(f) && c.test(f)
    const recursive = flags.some(f => isShort(f, /r/i) || /^--?rec/i.test(f))
    const force = flags.some(f => isShort(f, /f/i) || /^--?fo/i.test(f))
    const paths = args.filter(a => !a.startsWith('-'))
    if (recursive && force) return [[name, ...args].join(' '), ['rm -rf', ...paths].join(' ')]
  }
  return [[name, ...args].join(' ')]
}

// 규칙과 맞춰 볼 문장들: 쓴 그대로의 조각과 표기를 맞춘 조각
// 중괄호 안의 명령도 따로 본다   if ($ok) { git push }
const formsOf = (command: string) => segmentsOf(command).flatMap(s => [s, ...normalized(s), ...(/[{}]/.test(s) ? s.split(/[{}]/).flatMap(p => normalized(p)) : [])])

// 규칙 하나가 명령에 걸리는지   * 는 아무 글자, 끝의 :* 는 settings.json 표기(접두어)
export function ruleMatches(rule: string, command: string): boolean {
  const m = RULE.exec(rule.trim())
  if (m === null) return false
  const glob = (m[1] ?? '').replace(/:\*$/, '*').trim()
  if (glob === '') return false
  const re = new RegExp(`^${glob.split('*').map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`, 's')
  return formsOf(command).some(s => re.test(s))
}

// 막아야 하면 모델에게 줄 거절 문장, 아니면 undefined
export async function refusalOf($: EngineInterface, command: string): Promise<string | undefined> {
  const settings = await readAppSettingsStrict($)
  const rule = (settings?.permission?.disallowedTools ?? []).find(r => ruleMatches(r, command))
  if (rule === undefined) return undefined
  const en = settings?.language === 'en'
  const short = command.replace(/\s+/g, ' ').trim().slice(0, 120)

  // git push 는 원격 예약 작업 세션이 켜져 있으면 그쪽에 승인을 묻는다 | 승인은 원격에서 이 세션으로 보내는 지시(예약 턴 아님)로 온다
  const isPush = formsOf(command).some(s => PUSH.test(s))
  const remoteOn = settings?.remote?.enabled === true && (await readRemoteState($))?.sessionId !== undefined
  if (isPush && remoteOn) {
    const id = (await $.session.id()).slice(0, 8)
    const label = labelOf(await $.session.cwd())
    // 승인 요청을 남기지 못해도 명령은 막는다(아래 일반 거절 문장)
    const asked = await sendToRemote($, en
      ? `${NOTICE_MARK} approval needed · ${label} · ${id}: a scheduled job wants to run \`${short}\`. To allow it, send session ${id} an instruction such as "push now".`
      : `${NOTICE_MARK} 승인 요청 · ${label} · ${id}: 예약 실행이 \`${short}\` 를 하려 합니다. 허용하려면 세션 ${id} 에 "지금 push 해" 같은 지시를 보내 주세요.`).catch(() => false)
    if (asked) {
      return en
        ? 'clock-out: git push during a scheduled job needs the user\'s approval; it was asked in the remote jobs session. Do not push now. Finish the rest and say in the result that the push waits for approval.'
        : 'clock-out: 예약 실행 중 git push 는 사용자 승인이 필요해 원격 예약 작업 세션에 승인을 요청했습니다. 지금은 push 하지 말고 나머지를 마친 뒤, 결과에 "push 는 승인 대기" 라고 적으세요.'
    }
  }
  return en
    ? `clock-out: during a scheduled job this command is not run (block list in the clock-out app: ${rule}). Skip this step and say in the result that it was not done.`
    : `clock-out: 예약 실행 중에는 이 명령을 실행하지 않습니다(clock-out 앱 차단 목록: ${rule}). 이 단계는 건너뛰고 결과에 "하지 않음" 으로 적으세요.`
}

const CHECK_FAILED = 'clock-out: 차단 목록을 확인하지 못해 예약 실행 중에는 이 명령을 실행하지 않습니다. 이 단계는 건너뛰고 결과에 "하지 않음" 으로 적으세요.'

export function registerGuard(on: On): void {
  // PowerShell 은 정규식으로 씀 | 도구 이름 타입은 그 PC 에 켜진 도구로 만들어져 PowerShell 도구가 없는 PC(CI 러너)에서는 'PowerShell' 글자가 타입 오류
  on('tool.call', { tool: ['Bash', /^PowerShell$/] }, async ($, e, next) => {
    if (!isScheduledTurn()) return next(e)
    // 검사 자체가 실패하면 실행하지 않는다 | 아래 .catch 로 넘기면 막으려던 명령이 그대로 실행됨
    const refusal = await refusalOf($, String((e as { command?: unknown }).command ?? '')).catch(() => CHECK_FAILED)
    return refusal === undefined ? next(e) : { deny: refusal }
  }).catch((_$, e, next) => next(e))
}
