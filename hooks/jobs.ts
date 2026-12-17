import type { EngineInterface, On } from 'claude-code'

import { readAppSettings } from './appSettings'
import { clockOutPaths, sessionFilePath } from './paths'
import { renewalDeletes } from './reregister'
import { readSessionFile, touchStamp, updateOwnSession } from './sessionFile'
import { liveJobs, RUN_MODES, WEEK_MS } from './schema'
import { checkZone } from './zoneGuard'
import type { Job, Renewal, RunMode } from './schema'

// job_mode: the model names a job (jobs[].title) and sets how the app shows it when it fires (jobs[].mode). Every session gets it, unlike the
// remote jobs session's tools (status / send / open_remote in remote.ts).
export const JOB_MODE_TOOL = {
  name: 'job_mode',
  description: 'clock-out: 예약의 제목과 실행 방식을 정한다. CronCreate 로 예약을 만든 직후 항상 호출한다. ' +
    'title 은 알림·목록에 보일 짧은 제목(무슨 일인지 바로 알 수 있게, 20자 안팎, 예: "주간 보고 정리", "develop pull 후 빌드"). ' +
    'mode: 리마인더·사용자에게 질문하거나 결과를 직접 보여 줘야 하는 예약은 open(예약 시각에 그 세션을 터미널 창으로 띄움), ' +
    '사용자가 실행 사실만 알면 되는 것은 notify(백그라운드로 실행하고 시작·답 대기 때 데스크톱 알림), ' +
    '무인 작업은 생략(앱 기본값). quiet(백그라운드로만 실행, 알림 없음)는 사용자가 원할 때 쓴다. ' +
    '정한 제목·방식을 사용자에게 한 줄로 알리고, 사용자가 바꾸라고 하면 다시 호출.',
  inputSchema: {
    type: 'object',
    properties: {
      jobId: { type: 'string', description: 'CronCreate 가 돌려준 예약 id' },
      title: { type: 'string', description: '알림·목록에 보일 짧은 제목' },
      mode: { type: 'string', enum: [...RUN_MODES], description: '생략하면 앱 기본값' },
    },
    required: ['jobId', 'title'],
  },
} as const

// Called at session.start in every session (the remote jobs session included)
export async function startJobModeTool($: EngineInterface): Promise<void> {
  await $.tool.register({ ...JOB_MODE_TOOL, inputSchema: JOB_MODE_TOOL.inputSchema as unknown as Record<string, unknown>, isDeferred: false })
}

const MODE_LABEL: Record<'ko' | 'en', Record<RunMode, string>> = {
  ko: { quiet: '조용히', notify: '알림', open: '화면에 열기' },
  en: { quiet: 'quiet', notify: 'notify', open: 'open on screen' },
}

async function language($: EngineInterface): Promise<'ko' | 'en'> {
  return (await readAppSettings($))?.language === 'en' ? 'en' : 'ko'
}

const TITLE_MAX = 40   // 알림 제목 줄에 들어가는 길이

// Records the title and mode on this session's own job. Returns the sentence the model reads.
// mode '' = 바꾸지 않음(앱 기본값 또는 이전 값), title '' = 바꾸지 않음
export async function setJobMode($: EngineInterface, jobId: string, mode: string, title = ''): Promise<string> {
  const lang = await language($)
  const name = title.replace(/\s+/g, ' ').trim().slice(0, TITLE_MAX)
  if (mode !== '' && !(RUN_MODES as readonly string[]).includes(mode)) {
    return lang === 'en' ? `clock-out: mode must be one of ${RUN_MODES.join(', ')}.` : `clock-out: mode 는 ${RUN_MODES.join(', ')} 중 하나여야 합니다.`
  }
  const wanted = mode === '' ? undefined : mode as RunMode
  let found = false
  let applied: RunMode | undefined   // 기록 뒤 그 예약의 실행 방식   mode 를 빼면 이전 값 그대로
  let live: string[] = []
  await updateOwnSession($, file => {
    const job = liveJobs(file).find(j => j.id === jobId.trim())
    live = liveJobs(file).map(j => j.id)
    if (job === undefined) return
    if (wanted !== undefined) job.mode = wanted
    if (name !== '') job.title = name
    applied = job.mode
    found = true
  })
  if (!found) {
    const ids = live.length > 0 ? live.join(', ') : (lang === 'en' ? 'none' : '없음')
    return lang === 'en'
      ? `clock-out: no live job "${jobId}" in this session (jobs here: ${ids}). Nothing recorded.`
      : `clock-out: 이 세션에 "${jobId}" 예약이 없습니다(이 세션의 예약: ${ids}). 기록하지 않았습니다.`
  }
  await touchStamp($)
  const label = applied === undefined ? (lang === 'en' ? 'app default' : '앱 기본값') : `${MODE_LABEL[lang][applied]}(${applied})`
  const named = name === '' ? '' : (lang === 'en' ? ` titled "${name}"` : ` 제목 "${name}",`)
  return lang === 'en'
    ? `clock-out: job ${jobId}${named} will run as ${label}. Tell the user in one line; call again if they want another title or mode.`
    : `clock-out: 예약 ${jobId} 을${named} 실행 방식 ${label} 로 정했습니다. 사용자에게 한 줄로 알리고, 바꾸라고 하면 다시 부르세요.`
}

// The line added to a CronCreate result so the model remembers job_mode (title always, mode when it matters)
async function modeHint($: EngineInterface, jobId: string): Promise<string> {
  const tool = `mcp__clock-out__${JOB_MODE_TOOL.name}`
  return (await language($)) === 'en'
    ? `clock-out: now call ${tool} for this job (jobId "${jobId}") with a short title the user will see in notices (what it does, about 20 characters). Add mode "open" for a reminder, a question to the user or a result the user must see; "notify" when the user only needs to know it ran; leave mode out for unattended work (the app's default). Tell the user the title and mode in one line.`
    : `clock-out: 이 예약(jobId "${jobId}")에 ${tool} 를 지금 호출하세요. title 에는 알림에서 무슨 일인지 바로 알 수 있는 짧은 제목(20자 안팎)을 넣고, 리마인더·사용자에게 묻는 일·사용자가 결과를 직접 봐야 하는 예약이면 mode "open", 실행 사실만 알면 되면 "notify", 무인 작업이면 mode 를 빼세요(앱 기본값). 정한 제목과 방식을 사용자에게 한 줄로 알려 주세요.`
}

// The renewal (reregister.ts) this CronCreate re-creates: same cron and prompt, the old job already deleted
function isRenewalOf(renewal: Renewal | undefined, cron: string, prompt: string): renewal is Renewal {
  return renewal !== undefined && renewal.phase !== 'intent' && renewal.cron === cron && renewal.prompt.trim() === prompt.trim()
}

async function renewalOf($: EngineInterface, cron: string, prompt: string): Promise<boolean> {
  try {
    const file = await readSessionFile($, sessionFilePath(await clockOutPaths($), await $.session.id()))
    return isRenewalOf(file?.renewal, cron, prompt)
  } catch {
    return false
  }
}

// Records what the model (or this plugin) does with CronCreate / CronDelete / CronList into the session file.
// The tool result is the source: CronCreate answers the job id and nextFireAt (the real next run, scheduler offset included).
export function registerJobs(on: On): void {
  on('tool.call', { tool: 'CronCreate' }, async ($, e, next) => {
    // 1. 근무일에 비워 둘 시간(예: 04:00 ~ 09:00)에 도는 예약은 한 번 거절해 사용자에게 묻게 한다
    //    갱신 중인 예약을 다시 만드는 것(옛 예약은 이미 지움)은 사용자가 고른 시각이므로 묻지 않는다
    const renewing = await renewalOf($, e.cron, e.prompt)
    const refusal = renewing ? undefined : await checkZone($, e.cron).catch(() => undefined)
    if (refusal !== undefined) return { deny: refusal }
    // 2. 걸린 예약을 세션 파일에 기록
    const ran = await next(e)
    if (ran.deny !== undefined || ran.result === undefined || ran.isError === true) return ran
    const r = ran.result
    const now = await $.clock.now()
    const job: Job = {
      id: r.id,
      cron: e.cron,
      prompt: e.prompt,
      recurring: r.recurring,
      humanSchedule: r.humanSchedule,
      createdAt: now,
      nextFireAt: r.nextFireAt,
    }
    if (r.recurring) job.expiresAt = now + WEEK_MS
    await updateOwnSession($, file => {
      // 7일 만료 전 재등록(reregister.ts)이면 지워진 옛 예약의 실행 방식을 이어받는다
      const renewed = file.jobs.filter(j => j.mode !== undefined && j.reregisterTriedAt !== undefined && j.cron === job.cron && j.prompt.trim() === job.prompt.trim()).pop()
      const renewal = isRenewalOf(file.renewal, job.cron, job.prompt) ? file.renewal : undefined
      const mode = renewal?.mode ?? renewed?.mode
      if (mode !== undefined) job.mode = mode
      const titled = file.jobs.filter(j => j.title !== undefined && j.cron === job.cron && j.prompt.trim() === job.prompt.trim()).pop()
      if (titled?.title !== undefined) job.title = titled.title   // 같은 예약을 다시 건 것: 제목은 이미 정해져 있음
      file.jobs = [...file.jobs.filter(j => j.id !== job.id), job]
      if (renewal !== undefined) delete file.renewal   // 갱신의 새 예약이 생겼으므로 갱신 기록을 지운다
    })
    await touchStamp($)
    // 3. 모델에게 job_mode 로 제목·실행 방식을 정하라고 한 줄 덧붙인다(사용자에게는 안 보임)
    if (job.title !== undefined) return ran
    const hint = await modeHint($, job.id)
    return { ...ran, context: [...(ran.context ?? []), hint] }
  }).catch((_$, e, next) => next(e))   // 기록 중 실패해도 도구 호출 결과는 그대로 흘려보낸다

  // the matcher takes built-in names or a pattern, so the plugin's own tool goes by a pattern (as in remote.ts)
  on('tool.call', { tool: /^mcp__clock-out__job_mode$/ }, async ($, e) => {
    const input = e as unknown as { jobId?: unknown; mode?: unknown; title?: unknown }
    return { result: await setJobMode($, String(input.jobId ?? ''), String(input.mode ?? ''), String(input.title ?? '')) }
  }).catch((_$, e, next) => next(e))

  on('tool.call', { tool: 'CronDelete' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined || ran.result === undefined || ran.isError === true) return ran
    const id = ran.result.id
    const now = await $.clock.now()
    const byRenewal = renewalDeletes.has(id)
    await updateOwnSession($, file => {
      for (const j of file.jobs) if (j.id === id && j.deletedAt === undefined) j.deletedAt = now
      // 갱신이 지운 것은 같은 쓰기에서 old_removed 로 — intent 인 채로 deletedAt 이 있으면 사용자가 지운 것
      if (byRenewal && file.renewal?.oldId === id) file.renewal.phase = 'old_removed'
    })
    await touchStamp($)
    return ran
  }).catch((_$, e, next) => next(e))   // 기록 중 실패해도 도구 호출 결과는 그대로 흘려보낸다

  // CronList is the truth for what is scheduled right now: --resume restores jobs from the transcript, one-shots
  // vanish after firing, recurring ones vanish after 7 days. Sync the file to it.
  on('tool.call', { tool: 'CronList' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined || ran.result === undefined || ran.isError === true) return ran
    await recordCronList($, ran.result.jobs)
    return ran
  }).catch((_$, e, next) => next(e))   // 기록 중 실패해도 도구 호출 결과는 그대로 흘려보낸다
}

const REBUILT_EXPIRY_MS = 3 * 60 * 60 * 1000

export type ListedJob = { id: string; cron: string; prompt: string; recurring?: boolean; humanSchedule?: string; nextFireAt?: number }

// Syncs the session file to a CronList answer. Called by the hook above and by heartbeat.ts, whose timer call does
// not pass through this plugin's own tool.call hooks (as the test kit shows).
// A file without startedAt was broken or deleted and made again (heartbeat.ts), so a job it does not know may be up to 7 days
// old: its expiry is put close, and reregister.ts renews it at its next check instead of trusting a date that may be too late.
export async function recordCronList($: EngineInterface, listed: readonly ListedJob[]): Promise<void> {
  const now = await $.clock.now()
  let changed = false
  await updateOwnSession($, file => {
    const seen = new Set<string>()
    for (const l of listed) {
      seen.add(l.id)
      const known = file.jobs.find(j => j.id === l.id)
      if (known === undefined) {
        const recurring = l.recurring !== false
        const job: Job = { id: l.id, cron: l.cron, prompt: l.prompt, recurring, humanSchedule: l.humanSchedule, createdAt: now, nextFireAt: l.nextFireAt }
        if (recurring) job.expiresAt = now + (file.startedAt === undefined ? REBUILT_EXPIRY_MS : WEEK_MS)
        file.jobs.push(job)
        changed = true
      } else {
        if (known.nextFireAt !== l.nextFireAt) { known.nextFireAt = l.nextFireAt; changed = true }
        if (known.goneAt !== undefined) { delete known.goneAt; changed = true }   // came back (restored by --resume)
      }
    }
    for (const j of file.jobs) {
      if (!seen.has(j.id) && j.deletedAt === undefined && j.goneAt === undefined && j.firedAt === undefined) {
        j.goneAt = now
        changed = true
      }
    }
  })
  if (changed) await touchStamp($)
}

// Asks CronList and records the answer, for timers: a call from a timer does not pass through the CronList hook above,
// so calling the tool alone leaves the file (nextFireAt of a recurring job) as it was.
export async function syncCronList($: EngineInterface): Promise<void> {
  try {
    const listed = await $.tool.call({ tool: 'CronList' })
    if (listed.deny === undefined && listed.isError !== true && listed.result !== undefined) await recordCronList($, listed.result.jobs)
  } catch {
    // refused or unavailable: the file keeps what it had
  }
}
