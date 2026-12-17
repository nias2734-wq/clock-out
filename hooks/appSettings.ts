import type { EngineInterface } from 'claude-code'

import { clockOutPaths } from './paths'
import type { WorkHours } from './timeline'

// The desktop app's settings file (<config>/clock-out/app-settings.json), read-only from here. Absent without the app.
export type AppSettingsFile = {
  language?: 'ko' | 'en'
  workHours?: WorkHours & { weekdays?: number[] }
  alignPing?: { enabled?: boolean; resetHours?: number[] }
  remote?: { enabled?: boolean; notify?: 'off' | 'failures' | 'all' }
  permission?: { mode?: 'work' | 'bypass'; allowedTools?: string[]; disallowedTools?: string[] }   // disallowedTools: 예약 실행 턴에서만 막는 명령   "Bash(git push*)"
}

let lastRead: AppSettingsFile | undefined   // what the last good read gave

// Undefined only when there is no such file. Locked or not valid JSON: what the last good read gave, else it throws,
// for a caller that must not take "could not be read" for "nothing is set" (guard.ts).
export async function readAppSettingsStrict($: EngineInterface): Promise<AppSettingsFile | undefined> {
  const path = `${(await clockOutPaths($)).root}/app-settings.json`
  try {
    if (!(await $.fs.exists(path))) { lastRead = undefined; return undefined }
    const text = await $.fs.read(path)
    if (typeof text !== 'string') throw new Error('app-settings.json is not text')
    lastRead = JSON.parse(text.replace(/^\uFEFF/, '')) as AppSettingsFile
    return lastRead
  } catch (err) {
    if (lastRead !== undefined) return lastRead
    throw err
  }
}

export async function readAppSettings($: EngineInterface): Promise<AppSettingsFile | undefined> {
  return readAppSettingsStrict($).catch(() => undefined)
}
