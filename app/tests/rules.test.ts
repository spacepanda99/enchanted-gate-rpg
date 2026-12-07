import { describe, expect, it } from 'vitest';
import { GameState } from '../src/game/state';
import { GATE, layoutIsReachable, NPC, SEED, SPAWN } from '../src/game/level';

function fakeInput(held: string[] = [], pressed: string[] = []) {
  const pressedSet = new Set(pressed);
  return {
    held: new Set(held),
    pressed: pressedSet,
    consume(code: string) {
      const present = pressedSet.has(code);
      pressedSet.delete(code);
      return present;
    },
    clear() {
      pressedSet.clear();
    },
    dispose() {},
  };
}

describe('level layout', () => {
  it('keeps the NPC, seed and gate reachable from spawn via a stepping-stone lane', () => {
    expect(layoutIsReachable()).toBe(true);
  });
});

describe('core loop invariants', () => {
  it('starts at spawn with no flags set', () => {
    const s = new GameState();
    expect(s.x).toBe(SPAWN.x);
    expect(s.z).toBe(SPAWN.z);
    expect(s.hasSeed).toBe(false);
    expect(s.talkedToNpc).toBe(false);
    expect(s.gateOpen).toBe(false);
  });

  it('cannot open the gate without the seed, even in range', () => {
    const s = new GameState();
    s.x = GATE.x;
    s.z = GATE.z;
    s.step(1 / 60, fakeInput([], ['KeyE']));
    expect(s.gateOpen).toBe(false);
    expect(s.lastPrompt.kind).toBe('gate-needs-seed');
  });

  it('picks up the seed exactly once, then the gate opens in range', () => {
    const s = new GameState();
    s.x = SEED.x;
    s.z = SEED.z;
    s.step(1 / 60, fakeInput([], ['KeyE']));
    expect(s.hasSeed).toBe(true);

    // Re-pressing E on the now-empty seed spot must not double-grant anything observable.
    s.step(1 / 60, fakeInput([], ['KeyE']));
    expect(s.hasSeed).toBe(true);

    s.x = GATE.x;
    s.z = GATE.z;
    s.step(1 / 60, fakeInput([], ['KeyE']));
    expect(s.gateOpen).toBe(true);
    expect(s.lastPrompt.kind).toBe('gate-open');
  });

  it('talking to the NPC is idempotent and only changes the hint text, not game-ending state', () => {
    const s = new GameState();
    s.x = NPC.x;
    s.z = NPC.z;
    s.step(1 / 60, fakeInput([], ['KeyE']));
    expect(s.talkedToNpc).toBe(true);
    expect(s.lastPrompt.kind).toBe('npc-hint');
    s.step(1 / 60, fakeInput([], ['KeyE']));
    expect(s.talkedToNpc).toBe(true);
  });

  it('blocks crossing the stream outside the stepping-stone lanes', () => {
    const s = new GameState();
    s.x = 0;
    s.z = STREAM_PROBE_Z;
    const before = { x: s.x, z: s.z };
    s.step(1 / 60, fakeInput(['KeyS']));
    expect(s.z).toBeCloseTo(before.z, 5);
  });

  it('restart clears every flag and returns to spawn', () => {
    const s = new GameState();
    s.x = SEED.x;
    s.z = SEED.z;
    s.step(1 / 60, fakeInput([], ['KeyE']));
    expect(s.hasSeed).toBe(true);
    s.restart();
    expect(s.hasSeed).toBe(false);
    expect(s.x).toBe(SPAWN.x);
    expect(s.z).toBe(SPAWN.z);
  });
});

const STREAM_PROBE_Z = 0.5;
