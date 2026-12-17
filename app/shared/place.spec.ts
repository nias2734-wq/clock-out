import { describe, expect, it } from 'vitest'

import { clampInto } from './place'

describe('clampInto', () => {
  const left = { x: -1920, y: 0, width: 1920, height: 1040 }   // a second screen left of the main one
  it('keeps a position on a second screen', () => {
    expect(clampInto(left, -1500, 8, 720, 40)).toEqual({ x: -1500, y: 8 })
  })
  it('a folded badge keeps its place at the right edge, where the open bar would not fit', () => {
    const main = { x: 0, y: 0, width: 1920, height: 1040 }
    expect(clampInto(main, 1780, 8, 126, 40)).toEqual({ x: 1780, y: 8 })
    expect(clampInto(main, 1780, 8, 720, 40)).toEqual({ x: 1200, y: 8 })
  })
  it('brings a position outside every screen back in', () => {
    expect(clampInto(left, -5000, 3000, 720, 40)).toEqual({ x: -1920, y: 1000 })
  })
})
