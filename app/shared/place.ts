// Where a window goes on a screen. Pure; the screens come from Electron (electron/main/index.ts).
export type Area = { x: number; y: number; width: number; height: number }

// The position moved as little as needed to keep the whole window inside the area
export function clampInto(area: Area, x: number, y: number, width: number, height: number): { x: number; y: number } {
  return {
    x: Math.max(area.x, Math.min(x, area.x + area.width - width)),
    y: Math.max(area.y, Math.min(y, area.y + area.height - height)),
  }
}
