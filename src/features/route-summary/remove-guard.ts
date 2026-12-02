/** Stops that carry the trip: the routed stores when a route exists, otherwise the remaining stops. */
export function routedStopCount(routedStoreIds: readonly string[] | undefined, remainingCount: number): number {
  return routedStoreIds !== undefined ? routedStoreIds.length : remainingCount;
}

/** The last routed store cannot be removed: an unrouted stop cannot carry a trip. */
export function canRemoveStop(routedCount: number): boolean {
  return routedCount > 1;
}
