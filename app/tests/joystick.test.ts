import { describe, expect, it } from 'vitest';
import { computeJoystick, directionToKeys } from '../src/ui/joystick-math';

describe('computeJoystick', () => {
  it('returns zero vector at rest', () => {
    const v = computeJoystick(0, 0, 60);
    expect(v).toEqual({ x: 0, z: 0, knobX: 0, knobY: 0 });
  });

  it('clamps the knob to the base radius when dragged beyond it', () => {
    const v = computeJoystick(300, 0, 60);
    expect(v.knobX).toBeCloseTo(60, 5);
    expect(v.knobY).toBeCloseTo(0, 5);
    expect(v.x).toBeCloseTo(1, 5);
  });

  it('scales proportionally inside the base radius', () => {
    const v = computeJoystick(30, 0, 60);
    expect(v.x).toBeCloseTo(0.5, 5);
    expect(v.knobX).toBeCloseTo(30, 5);
  });

  it('preserves direction on a diagonal drag', () => {
    const v = computeJoystick(40, -40, 60);
    expect(v.x).toBeGreaterThan(0);
    expect(v.z).toBeLessThan(0);
    expect(Math.hypot(v.knobX, v.knobY)).toBeCloseTo(Math.hypot(40, 40), 5);
  });

  it('rejects a non-positive radius', () => {
    expect(() => computeJoystick(1, 1, 0)).toThrow(RangeError);
  });
});

describe('directionToKeys', () => {
  it('produces no keys inside the deadzone', () => {
    expect(directionToKeys({ x: 0.1, z: -0.1 })).toEqual([]);
  });

  it('maps a forward push to KeyW', () => {
    expect(directionToKeys({ x: 0, z: -0.6 })).toEqual(['KeyW']);
  });

  it('maps a diagonal push to two keys', () => {
    expect(directionToKeys({ x: 0.6, z: -0.6 })).toEqual(['KeyW', 'KeyD']);
  });

  it('maps backward-left to KeyS and KeyA', () => {
    expect(directionToKeys({ x: -0.6, z: 0.6 })).toEqual(['KeyS', 'KeyA']);
  });
});
