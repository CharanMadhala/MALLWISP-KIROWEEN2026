export type TabKey = 'ArrowRight' | 'ArrowLeft' | 'Home' | 'End';

export function nextTabIndex(length: number, currentIndex: number, key: TabKey): number {
  if (length < 1) throw new Error('Tabs: length must be at least 1');
  if (key === 'Home') return 0;
  if (key === 'End') return length - 1;
  if (key === 'ArrowRight') return (currentIndex + 1) % length;
  return (currentIndex - 1 + length) % length;
}
