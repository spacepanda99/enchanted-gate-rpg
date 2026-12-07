export declare class FixedStep {
  constructor(step?: number, maxSteps?: number);
  step: number;
  maxSteps: number;
  accumulator: number;
  time: number;
  advance(seconds: number, update: (step: number, time: number) => void): number;
  reset(): void;
}

export declare class OnceLedger {
  constructor(ids?: string[]);
  ids: Set<string>;
  claim(id: string): boolean;
  has(id: string): boolean;
  snapshot(): string[];
  reset(): void;
}

export declare function sweepCircle(
  start: [number, number],
  end: [number, number],
  center: [number, number],
  combinedRadius: number,
): number | null;

export declare function damp(current: number, target: number, halfLife: number, dt: number): number;

export declare class InputState {
  constructor(target: EventTarget, documentTarget: Document, onSuspend?: () => void);
  held: Set<string>;
  pressed: Set<string>;
  consume(code: string): boolean;
  clear(): void;
  dispose(): void;
}

export declare function seededRandom(seed: number): () => number;
