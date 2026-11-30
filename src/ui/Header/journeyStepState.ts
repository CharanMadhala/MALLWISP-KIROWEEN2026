export type StepState = 'done' | 'current' | 'upcoming';

export function stepStateFor(current: number, position: number): StepState {
  if (position < current) return 'done';
  if (position === current) return 'current';
  return 'upcoming';
}
