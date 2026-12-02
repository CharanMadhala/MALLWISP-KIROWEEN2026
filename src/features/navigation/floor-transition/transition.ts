export type LiftDirection = 'up' | 'down';

/** How long the lift scene plays and stays on screen. Keep in step with `--motion-lift` in tokens.css. */
export const LIFT_SCENE_MS = 1600;
/** The scene is removed a little after the animation ends. */
export const LIFT_HOLD_MS = 2000;

export interface FloorTransitionModel {
  fromName: string;
  toName: string;
  direction: LiftDirection;
}

/** Floors are ordered from the lowest (order 0) upwards, so a higher destination means Bix rises. */
export function transitionDirection(fromOrder: number, toOrder: number): LiftDirection {
  return toOrder >= fromOrder ? 'up' : 'down';
}

export function transitionModel(input: { fromName: string; toName: string; fromOrder: number; toOrder: number }): FloorTransitionModel {
  return { fromName: input.fromName, toName: input.toName, direction: transitionDirection(input.fromOrder, input.toOrder) };
}
