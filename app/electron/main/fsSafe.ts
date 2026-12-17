import { copyFileSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

// In Electron 33.4.11 (Node 20.18.3) readFileSync(p, 'utf8') and existsSync(p) each keep about 190 bytes of native memory per call
// (18 MB per 100,000 calls; 0.15.0 reached 12 GB private memory in 4 days). These two do the same without it, measured at 0 MB per 100,000 calls.

// Instead of readFileSync(path, 'utf8'): reads a Buffer and decodes it. Throws like readFileSync when the file is missing
export function readText(path: string): string {
  return readFileSync(path).toString('utf8')
}

// Instead of existsSync(path)
export function exists(path: string): boolean {
  try { return statSync(path, { throwIfNoEntry: false }) !== undefined } catch { return false }
}

// Short busy waits: these run between synchronous reads and writes of one process, and a virus scanner holds a file only for a moment
const RETRIES = 4
function pause(i: number): void {
  const until = Date.now() + 20 * (i + 1)
  while (Date.now() < until) { /* wait */ }
}

// The text, or undefined when there is no such file. Throws when the file is there but cannot be read even after the retries:
// the caller must not take that for an empty file and write over it.
export function readTextIfAny(path: string): string | undefined {
  for (let i = 0; ; i++) {
    try { return readText(path) } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return undefined
      if (i >= RETRIES) throw err
      pause(i)
    }
  }
}

let tmpCount = 0

// temporary file → rename, so a reader never sees half a file; on Windows a rename can fail for a moment while a reader holds it
export function writeAtomic(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = `${path}.${process.pid}.${tmpCount++}.tmp`
  writeFileSync(tmp, text, 'utf8')
  for (let i = 0; ; i++) {
    try { renameSync(tmp, path); return } catch (err) {
      if (i >= RETRIES) { try { unlinkSync(tmp) } catch { /* gone */ } throw err }
      pause(i)
    }
  }
}

// Keeps a file that is not valid JSON beside the new one that is about to replace it
export function keepBroken(path: string): void {
  try { copyFileSync(path, `${path}.broken`) } catch { /* the new file is written all the same */ }
}
