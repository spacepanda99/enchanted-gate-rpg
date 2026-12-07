import { OnceLedger } from '../../lib/reference-core/core.mjs';
import { BOUNDS, GATE, isInStream, NPC, SEED, SPAWN, TREES } from './level';

/** Minimal shape GameState needs from an input source — satisfied by InputState and by the
 * keyboard+touch merge main.ts builds each frame, without requiring the full InputState class. */
export interface Controls {
  held: Set<string>;
  consume(code: string): boolean;
}

export type Prompt =
  | { kind: 'none' }
  | { kind: 'npc-hint' }
  | { kind: 'npc-range' }
  | { kind: 'seed-range' }
  | { kind: 'gate-needs-seed' }
  | { kind: 'gate-range' }
  | { kind: 'gate-open' };

const PLAYER_RADIUS = 0.4;
const MOVE_SPEED = 4.2;

export class GameState {
  x: number = SPAWN.x;
  z: number = SPAWN.z;
  facing = Math.PI;
  talkedToNpc = false;
  hasSeed = false;
  gateOpen = false;
  lastPrompt: Prompt = { kind: 'none' };
  private ledger = new OnceLedger();

  restart(): void {
    this.x = SPAWN.x;
    this.z = SPAWN.z;
    this.facing = Math.PI;
    this.talkedToNpc = false;
    this.hasSeed = false;
    this.gateOpen = false;
    this.lastPrompt = { kind: 'none' };
    this.ledger.reset();
  }

  private within(px: number, pz: number, x: number, z: number, radius: number): boolean {
    return (px - x) ** 2 + (pz - z) ** 2 <= radius * radius;
  }

  /** One fixed-step update: resolves movement + collision, then evaluates the current-range prompt. */
  step(dt: number, input: Controls): void {
    let dx = 0;
    let dz = 0;
    if (input.held.has('KeyW') || input.held.has('ArrowUp')) dz -= 1;
    if (input.held.has('KeyS') || input.held.has('ArrowDown')) dz += 1;
    if (input.held.has('KeyA') || input.held.has('ArrowLeft')) dx -= 1;
    if (input.held.has('KeyD') || input.held.has('ArrowRight')) dx += 1;

    if (dx !== 0 || dz !== 0) {
      const len = Math.hypot(dx, dz);
      dx /= len;
      dz /= len;
      this.facing = Math.atan2(dx, dz);
      let nx = this.x + dx * MOVE_SPEED * dt;
      let nz = this.z + dz * MOVE_SPEED * dt;

      // Stream: block crossing outside the stepping-stone lanes, axis-separated.
      if (isInStream(nx, this.z)) nx = this.x;
      if (isInStream(nx, nz)) nz = this.z;

      // Trees: push the player's circle back out of any trunk it would now overlap.
      for (const tree of TREES) {
        const dist = Math.hypot(nx - tree.x, nz - tree.z);
        const minDist = tree.r + PLAYER_RADIUS;
        if (dist < minDist && dist > 1e-6) {
          const push = minDist - dist;
          nx += ((nx - tree.x) / dist) * push;
          nz += ((nz - tree.z) / dist) * push;
        }
      }

      nx = Math.min(BOUNDS.xMax, Math.max(BOUNDS.xMin, nx));
      nz = Math.min(BOUNDS.zMax, Math.max(BOUNDS.zMin, nz));
      this.x = nx;
      this.z = nz;
    }

    if (input.consume('KeyE') || input.consume('Enter')) this.interact();
    this.evaluatePrompt();
  }

  private evaluatePrompt(): void {
    if (this.gateOpen) {
      this.lastPrompt = { kind: 'gate-open' };
      return;
    }
    if (this.within(this.x, this.z, GATE.x, GATE.z, GATE.radius)) {
      this.lastPrompt = this.hasSeed ? { kind: 'gate-range' } : { kind: 'gate-needs-seed' };
      return;
    }
    if (!this.hasSeed && this.within(this.x, this.z, SEED.x, SEED.z, SEED.radius)) {
      this.lastPrompt = { kind: 'seed-range' };
      return;
    }
    if (this.within(this.x, this.z, NPC.x, NPC.z, NPC.radius)) {
      this.lastPrompt = this.talkedToNpc ? { kind: 'npc-hint' } : { kind: 'npc-range' };
      return;
    }
    this.lastPrompt = { kind: 'none' };
  }

  private interact(): void {
    if (this.within(this.x, this.z, GATE.x, GATE.z, GATE.radius)) {
      if (this.hasSeed) this.gateOpen = true;
      return;
    }
    if (!this.hasSeed && this.within(this.x, this.z, SEED.x, SEED.z, SEED.radius)) {
      if (this.ledger.claim(SEED.id)) this.hasSeed = true;
      return;
    }
    if (this.within(this.x, this.z, NPC.x, NPC.z, NPC.radius)) {
      this.talkedToNpc = true;
      return;
    }
  }
}
