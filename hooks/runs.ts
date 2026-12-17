import type { EngineInterface, On } from 'claude-code'

import { syncCronList } from './jobs'
import { matchJob, RUNS_KEPT, taskOutcomeOf } from './schema'
import type { JobMatch, Run, SessionFile } from './schema'
import { touchStamp, updateOwnSession } from './sessionFile'
import { noteOrder, noteTurn, noticeOfRun, REPLY_MARK, sendToRemote, takeOrder } from './remote'
import { labelOf } from './overview'

// A scheduled job firing is a prompt the engine submits with origin.kind 'scheduled-trigger'; the turn it starts
// ends with turn.complete (agentId absent for the main loop). The pair becomes one Run on the session file.
// While it runs, the file says so (running), so the remote jobs session can warn before reopening this session.
// An instruction from the remote jobs session (ORDER_MARK) is answered back to it when its turn ends.

export type Pending = { prompt: string; firedAt: number; match?: JobMatch }   // match: decided when it fired (nextFireAt moves on later)
export type Outcome = { reason: string; durationMs: number; answer: string }

const CRONLIST_RESYNC_DELAY_MS = 1_500   // a fired one-shot has left CronList by then

function head(text: string, n: number): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, n)
}

// Pure: records the run on the file and marks a fired one-shot. Returns the run.
export function applyRun(file: SessionFile, pending: Pending, outcome: Outcome, finishedAt: number): Run {
  const match = pending.match ?? matchJob(file, pending.prompt, pending.firedAt)
  const job = match.job === undefined ? undefined : file.jobs.find(j => j.id === match.job?.id)
  const run: Run = {
    jobId: job?.id,
    ...(match.ambiguous === true ? { ambiguous: true as const } : {}),
    promptHead: head(pending.prompt, 120),
    firedAt: pending.firedAt,
    finishedAt,
    reason: outcome.reason,
    taskOutcome: taskOutcomeOf(outcome.reason),
    durationMs: outcome.durationMs,
    answerHead: head(outcome.answer, 200),
  }
  file.runs = [...file.runs, run].slice(-RUNS_KEPT)
  if (job !== undefined && !job.recurring && job.firedAt === undefined) job.firedAt = finishedAt
  return run
}

// Pure: marks the file as running the fired prompt, with the job it belongs to when the prompt matches one. Returns the match.
export function applyRunning(file: SessionFile, pending: Pending): JobMatch {
  const match = matchJob(file, pending.prompt, pending.firedAt)
  const jobId = match.job?.id
  file.running = { promptHead: head(pending.prompt, 120), firedAt: pending.firedAt, ...(jobId !== undefined ? { jobId } : {}), ...(match.ambiguous === true ? { ambiguous: true as const } : {}) }
  return match
}

let scheduledTurn = false   // 지금 턴이 예약 발화로 시작됐는지   guard.ts 가 차단 목록을 이 턴에만 적용
export const isScheduledTurn = (): boolean => scheduledTurn
let pending: Pending | undefined   // 지금 도는 예약 발화   turn.complete 에서 비움
export const isRunPending = (): boolean => pending !== undefined

export function registerRuns(on: On): void {
  on('prompt.submit', async ($, e, next) => {
    // 예약이 도는 중에 사용자가 한마디 입력해도 그 턴은 여전히 예약 실행이다   turn.complete 에서만 풀린다
    scheduledTurn = e.origin.kind === 'scheduled-trigger' || (scheduledTurn && pending !== undefined)
    if (e.origin.kind === 'scheduled-trigger') {
      const fired: Pending = { prompt: e.text, firedAt: await $.clock.now() }
      pending = fired
      await updateOwnSession($, file => { fired.match = applyRunning(file, fired) }).catch(() => undefined)
      await touchStamp($).catch(() => undefined)
      // 다른 훅이 이 발화를 막으면 턴이 생기지 않는다 | 그대로 두면 다음에 사용자가 시킨 일이 예약 실행으로 보임
      const forget = async () => {
        if (pending !== fired) return
        pending = undefined
        scheduledTurn = false
        await updateOwnSession($, file => { if (file.running?.firedAt === fired.firedAt) delete file.running }).catch(() => undefined)
      }
      try {
        const answer = await next(e)
        if ((answer as { drop?: unknown } | undefined)?.drop !== undefined) await forget()
        return answer
      } catch (err) {
        await forget()
        throw err
      }
    }
    noteOrder(e.text)   // typed or pasted with the mark; the inbox marks its own submissions
    return next(e)
  }).catch((_$, e, next) => next(e))

  // which turn a forwarded instruction started, so its answer is not taken from another turn
  on('turn.start', async (_$, e, next) => {
    if (e.agentId === undefined) noteTurn(e.turnId, e.text)
    return next(e)
  }).catch((_$, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const fired = pending
    if (e.agentId === undefined) scheduledTurn = false
    if (fired !== undefined && e.agentId === undefined) {
      pending = undefined
      const now = await $.clock.now()
      // a refusal carries its text as `text`, every other reason as `answer`
      const said = e as { answer?: string; text?: string }
      const outcome: Outcome = { reason: e.reason, durationMs: e.durationMs, answer: said.answer ?? said.text ?? '' }
      let run: Run | undefined
      let title: string | undefined   // 그 예약의 제목   원격 알림에 프롬프트 대신 보여 줌
      await updateOwnSession($, file => {
        const done = applyRun(file, fired, outcome, now)
        run = done
        title = file.jobs.find(j => j.id === done.jobId)?.title
        delete file.running
      })
      await touchStamp($)
      $.clock.after(CRONLIST_RESYNC_DELAY_MS, () => { void syncCronList($) })
      // the result to the remote jobs session, as the app's notify setting says
      const notice = run === undefined ? undefined : await noticeOfRun($, { ...run, title }).catch(() => undefined)
      if (notice !== undefined) await sendToRemote($, notice)
    } else if (e.agentId === undefined) {
      const asked = takeOrder(e.turnId)
      if (asked === undefined) return next(e)
      const said = e as { answer?: string; text?: string }
      const label = labelOf(await $.session.cwd())
      const short = (await $.session.id()).slice(0, 8)
      await sendToRemote($, `${REPLY_MARK} ${label} · ${short} ("${asked}"): ${head(said.answer ?? said.text ?? e.reason, 600)}`)
    }
    return next(e)
  }).catch((_$, e, next) => next(e))
}
