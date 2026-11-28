// Radians: the table stays almost level so the HTML seats never drift.
export const COUNCIL_TILT = 0.012;
export function councilTilt(pointer: number, still: boolean): number {
  return still ? 0 : Math.max(-1, Math.min(1, pointer)) * COUNCIL_TILT;
}
export function settle(current: number, target: number, delta: number): number {
  return current + (target - current) * (1 - Math.exp(-3 * Math.max(0, Math.min(delta, 0.05))));
}
