import { computeJoystick, directionToKeys } from './joystick-math';

/** On-screen virtual joystick + interact button for touch devices. Feeds the same key codes
 * GameState.step already understands, so the simulation layer stays input-source-agnostic. */
export class TouchControls {
  private vector = { x: 0, z: 0 };
  private interactQueued = false;
  private activePointerId: number | null = null;
  private baseCenter = { x: 0, y: 0 };
  private readonly maxRadius = 46;
  private readonly knob: HTMLDivElement;
  private readonly base: HTMLDivElement;
  private readonly interactButton: HTMLButtonElement;

  constructor(container: HTMLElement) {
    const root = document.createElement('div');
    root.id = 'touch-controls';
    root.innerHTML = `
      <div id="joystick-base"><div id="joystick-knob"></div></div>
      <button id="interact-button" type="button" aria-label="Interact"></button>
    `;
    container.appendChild(root);
    this.base = root.querySelector('#joystick-base') as HTMLDivElement;
    this.knob = root.querySelector('#joystick-knob') as HTMLDivElement;
    this.interactButton = root.querySelector('#interact-button') as HTMLButtonElement;

    this.base.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.activePointerId = e.pointerId;
      const rect = this.base.getBoundingClientRect();
      this.baseCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      this.applyPointer(e);
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      this.applyPointer(e);
    });
    const release = (e: PointerEvent): void => {
      if (e.pointerId !== this.activePointerId) return;
      this.activePointerId = null;
      this.vector = { x: 0, z: 0 };
      this.knob.style.transform = 'translate(-50%, -50%)';
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);

    this.interactButton.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.interactQueued = true;
    });
  }

  private applyPointer(e: PointerEvent): void {
    const dx = e.clientX - this.baseCenter.x;
    const dy = e.clientY - this.baseCenter.y;
    const v = computeJoystick(dx, dy, this.maxRadius);
    this.vector = { x: v.x, z: v.z };
    this.knob.style.transform = `translate(calc(-50% + ${v.knobX}px), calc(-50% + ${v.knobY}px))`;
  }

  /** Digital key codes equivalent to the current joystick deflection, for merging with real keyboard input. */
  heldKeys(): string[] {
    return directionToKeys(this.vector);
  }

  consumeInteract(): boolean {
    if (this.interactQueued) {
      this.interactQueued = false;
      return true;
    }
    return false;
  }

  /** Empty label hides/disables the button so it only ever acts when something is actually interactable. */
  setInteractLabel(label: string): void {
    this.interactButton.textContent = label;
    this.interactButton.classList.toggle('active', label.length > 0);
  }
}
