import type { Prompt } from '../game/state';

const TEXT: Record<Prompt['kind'], string> = {
  none: '',
  'npc-range': 'Press E to talk to the garden spirit',
  'npc-hint': 'The spirit: "The moonlit seed by the purple blooms will open the gate."',
  'seed-range': 'Press E to pick up the seed',
  'gate-needs-seed': 'The gate needs something to open',
  'gate-range': 'Press E to open the gate',
  'gate-open': 'The gate opens...',
};

/** Short label for the on-screen touch interact button; empty hides/disables it. */
export const INTERACT_LABEL: Record<Prompt['kind'], string> = {
  none: '',
  'npc-range': 'Talk',
  'npc-hint': 'Talk',
  'seed-range': 'Take',
  'gate-needs-seed': '',
  'gate-range': 'Open',
  'gate-open': '',
};

export class Hud {
  private readonly panel: HTMLElement;

  constructor() {
    const panel = document.getElementById('hud-panel');
    if (!panel) throw new Error('missing #hud-panel');
    this.panel = panel;
  }

  update(prompt: Prompt): void {
    const text = TEXT[prompt.kind];
    this.panel.textContent = text;
    this.panel.classList.toggle('visible', text.length > 0);
  }
}
