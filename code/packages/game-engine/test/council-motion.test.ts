import { describe, expect, it } from 'vitest';
import { councilTilt, settle, COUNCIL_TILT } from '../../../apps/web/lib/council-motion';

describe('restrained council motion', () => {
  it('caps tilt at 0.012 radians even for extreme pointer values', () => {
    expect(COUNCIL_TILT).toBe(0.012);
    expect(councilTilt(10, false)).toBe(0.012);
    expect(councilTilt(-10, false)).toBe(-0.012);
  });
  it('does not tilt with reduced motion', () => {
    expect(councilTilt(1, true)).toBe(0);
    expect(councilTilt(-1, true)).toBe(0);
  });
  it('settles without overshooting and clamps paused frame deltas', () => {
    const position = settle(0, 0.012, 0.016);
    expect(position).toBeGreaterThan(0);
    expect(position).toBeLessThan(0.012);
    expect(settle(0, 0.012, 5)).toBe(settle(0, 0.012, 0.05));
  });
});
