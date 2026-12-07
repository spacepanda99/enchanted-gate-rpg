export interface JoystickVector {
  x: number;
  z: number;
  knobX: number;
  knobY: number;
}

/** Pure clamp-to-circle math for a virtual joystick, kept separate from the DOM for unit testing. */
export function computeJoystick(dx: number, dy: number, maxRadius: number): JoystickVector {
  if (!(maxRadius > 0)) throw new RangeError('maxRadius must be positive');
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 0, z: 0, knobX: 0, knobY: 0 };
  const clamped = Math.min(len, maxRadius);
  const knobX = (dx / len) * clamped;
  const knobY = (dy / len) * clamped;
  return { x: knobX / maxRadius, z: knobY / maxRadius, knobX, knobY };
}

/** Maps an analog -1..1 vector to the same digital key codes GameState already understands. */
export function directionToKeys(v: { x: number; z: number }, deadzone = 0.35): string[] {
  const keys: string[] = [];
  if (v.z < -deadzone) keys.push('KeyW');
  if (v.z > deadzone) keys.push('KeyS');
  if (v.x < -deadzone) keys.push('KeyA');
  if (v.x > deadzone) keys.push('KeyD');
  return keys;
}
