let skipPause = false;

/**
 * Runs a navigation that must not ask to pause (a forward move on purpose, or Start over).
 * The router checks blockers synchronously inside `navigate`, so the flag only lives for that call.
 * Location state is not used because Back would replay it from the history entry.
 */
export function navigateWithoutPause(go: () => void): void {
  skipPause = true;
  try {
    go();
  } finally {
    skipPause = false;
  }
}

export function isPauseSkipped(): boolean {
  return skipPause;
}
