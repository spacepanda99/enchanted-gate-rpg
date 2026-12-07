import { FixedStep, InputState } from '../lib/reference-core/core.mjs';
import type { Controls } from './game/state';
import { GameState } from './game/state';
import { Hud, INTERACT_LABEL } from './ui/hud';
import { TouchControls } from './ui/touch-controls';
import { GateWorld } from './world/scene';

const canvasHost = document.getElementById('app') as HTMLDivElement;
const canvas = document.createElement('canvas');
canvasHost.prepend(canvas);

const state = new GameState();
const world = new GateWorld(canvas);
const hud = new Hud();
const touch = new TouchControls(canvasHost);
const fixedStep = new FixedStep(1 / 60, 8);

function resize(): void {
  world.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

let suspended = false;
const input = new InputState(window, document, () => {
  suspended = true;
});
window.addEventListener('focus', () => {
  suspended = false;
});

const restartButton = document.getElementById('restart');
restartButton?.addEventListener('click', () => {
  state.restart();
  input.clear();
});

/** Merges real keyboard input with the virtual joystick/button so GameState stays input-source-agnostic. */
function buildControls(): Controls {
  const held = new Set(input.held);
  for (const key of touch.heldKeys()) held.add(key);
  return {
    held,
    consume(code: string): boolean {
      if ((code === 'KeyE' || code === 'Enter') && touch.consumeInteract()) return true;
      return input.consume(code);
    },
  };
}

let lastTime = performance.now();
function frame(now: number): void {
  const elapsed = Math.max(0, (now - lastTime) / 1000);
  lastTime = now;

  if (!suspended) {
    const controls = buildControls();
    fixedStep.advance(elapsed, (dt) => state.step(dt, controls));
  }

  hud.update(state.lastPrompt);
  touch.setInteractLabel(INTERACT_LABEL[state.lastPrompt.kind]);
  world.render(state, elapsed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
