import { Component, Suspense } from 'react';
import type { ReactNode } from 'react';

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

class SceneBoundary extends Component<BoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Wraps a lazy scene. The static fallback shows while the chunk loads and stays if the chunk fails, so the screen always works. */
export function LazyScene({ fallback, children }: BoundaryProps) {
  return (
    <SceneBoundary fallback={fallback}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </SceneBoundary>
  );
}
