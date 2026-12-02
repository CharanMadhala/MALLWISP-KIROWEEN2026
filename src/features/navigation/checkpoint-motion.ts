export type Vec3 = readonly [number, number, number];

/** How long Bix takes to hop to the next confirmed node, and how long the marker pulses. */
export const HOP_MS = 450;
export const PULSE_MS = 450;
/** Peak height of the hop in metres, and the peak extra size of the pulse. */
export const HOP_HEIGHT_M = 2.5;
export const PULSE_GAIN = 0.25;

export function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t));
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

/** Position of Bix `t` (0 to 1) of the way through a hop: eased along the ground, with a parabolic lift. */
export function hopPosition(from: Vec3, to: Vec3, t: number): [number, number, number] {
  const k = easeInOutCubic(t);
  const lift = 4 * HOP_HEIGHT_M * clamp01(t) * (1 - clamp01(t));
  return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + lift, from[2] + (to[2] - from[2]) * k];
}

/** Size multiplier of the marker pulse: 1 at both ends, 1 + PULSE_GAIN at the middle. */
export function pulseScale(t: number): number {
  const x = clamp01(t);
  return 1 + PULSE_GAIN * Math.sin(Math.PI * x);
}

export interface StepLike {
  index: number;
}

/** The step to highlight after a confirmation: the one at the confirmed count, or none when the route is finished. */
export function highlightedStep<T extends StepLike>(steps: readonly T[], confirmed: number): T | undefined {
  return steps.find((step) => step.index === confirmed);
}

export function samePosition(a: Vec3, b: Vec3): boolean {
  return Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(a[2] - b[2]) < 1e-6;
}
