/** Authored level layout: positions are in world units on the XZ ground plane, Y is up. */

export const SPAWN = { x: 0, z: 7.5 } as const;

export const NPC = { id: 'npc-spirit', x: -3, z: 3, radius: 1.5 } as const;
export const SEED = { id: 'seed', x: 3.2, z: 3.2, radius: 1.3 } as const;
export const GATE = { id: 'gate', x: 0, z: -6, radius: 1.8 } as const;

/** Stream blocks the whole x range at these z values, except two stepping-stone lanes. */
export const STREAM = { zMin: -1, zMax: 2 } as const;
export const STEPPING_LANES = [
  { xMin: -2.4, xMax: -1.2 },
  { xMin: 1.2, xMax: 2.4 },
] as const;

/** Tree trunks as circular obstacles; kept clear of the stepping lanes and points of interest. */
export const TREES: Array<{ x: number; z: number; r: number }> = [
  { x: -5.5, z: 6, r: 0.55 },
  { x: -4.6, z: 3.2, r: 0.5 },
  { x: 5.4, z: 6.2, r: 0.55 },
  { x: 4.6, z: 3.4, r: 0.5 },
  { x: -5.8, z: -2.5, r: 0.55 },
  { x: -5.2, z: -6.5, r: 0.5 },
  { x: 5.6, z: -2.8, r: 0.55 },
  { x: 5.0, z: -6.3, r: 0.5 },
  { x: -0.2, z: -8.5, r: 0.6 },
];

export const BOUNDS = { xMin: -7, xMax: 7, zMin: -9.2, zMax: 9.2 } as const;

export function isInStream(x: number, z: number): boolean {
  if (z < STREAM.zMin || z > STREAM.zMax) return false;
  return !STEPPING_LANES.some((lane) => x >= lane.xMin && x <= lane.xMax);
}

/** True when every point of interest is reachable from spawn via a stepping-stone lane (sanity check, not a pathfinder). */
export function layoutIsReachable(): boolean {
  const reachesGate = STEPPING_LANES.some(
    (lane) => GATE.x >= lane.xMin - GATE.radius && GATE.x <= lane.xMax + GATE.radius,
  );
  const npcOnSpawnSide = NPC.z > STREAM.zMax;
  const seedOnSpawnSide = SEED.z > STREAM.zMax;
  return reachesGate && npcOnSpawnSide && seedOnSpawnSide;
}
