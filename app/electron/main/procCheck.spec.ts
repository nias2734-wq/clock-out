import { beforeEach, describe, expect, it, vi } from 'vitest'

// PowerShell answers from here: "pid start" lines, or an error
const ps = vi.hoisted(() => ({ out: '' as string | undefined, calls: 0 }))
vi.mock('node:child_process', () => ({
  execFile: (_c: string, _a: string[], _o: unknown, cb: (err: Error | null, out: string) => void) => { ps.calls++; cb(ps.out === undefined ? new Error('failed') : null, ps.out ?? '') },
}))
vi.mock('./capture', () => ({ isCapture: () => false }))
vi.mock('./log', () => ({ log: () => undefined }))

import { checkProcesses, isOwnProcess, ownerOf, parseStarts } from './procCheck'

const START = '134100000000000001'
const OTHER = '134200000000000002'

describe.runIf(process.platform === 'win32')('procCheck', () => {
  beforeEach(() => { ps.calls = 0 })

  it('parses the lines PowerShell prints', () => {
    expect([...parseStarts(`12 ${START}\r\nnoise\r\n 34 ${OTHER}\r\n`)]).toEqual([[12, START], [34, OTHER]])
  })

  it('a pid now used by another program is not the session; an unchecked or matching one is', async () => {
    ps.out = `101 ${START}\r\n102 ${OTHER}\r\n`
    const own = { pid: 101, procStart: START }
    const reused = { pid: 102, procStart: START }
    expect(isOwnProcess(reused)).toBe(true)   // not checked yet
    checkProcesses([own, reused])
    await vi.waitFor(() => expect(isOwnProcess(reused)).toBe(false))
    expect(isOwnProcess(own)).toBe(true)
    expect(isOwnProcess({ pid: 102, procStart: OTHER })).toBe(true)   // a new session under the same pid
    checkProcesses([own, reused])
    expect(ps.calls).toBe(1)   // known for 10 minutes
  })

  it('before a process is ended: another program, or no answer, is told apart', async () => {
    ps.out = `7 ${OTHER}`
    expect(await ownerOf({ pid: 7, procStart: OTHER })).toBe('same')
    expect(await ownerOf({ pid: 7, procStart: START })).toBe('other')
    ps.out = undefined
    expect(await ownerOf({ pid: 7, procStart: START })).toBe('unknown')
    expect(await ownerOf({ pid: 7 })).toBe('same')   // a record without a start time
  })
})

describe.runIf(process.platform === 'win32')('ownerOf and the session list', () => {
  it('a reused pid found right before a stop is left out of the list at once', async () => {
    const r = { pid: 901, procStart: START }
    expect(isOwnProcess(r)).toBe(true)
    ps.out = `901 ${OTHER}`
    expect(await ownerOf(r)).toBe('other')
    expect(isOwnProcess(r)).toBe(false)
  })
})
