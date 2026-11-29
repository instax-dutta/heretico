/** A live snapshot is stale as soon as it is older than the committed one. */
export function isLiveFresh(committedUpdatedAt, liveUpdatedAt) {
  const committed = Date.parse(committedUpdatedAt);
  const live = Date.parse(liveUpdatedAt);
  return Number.isFinite(committed) && Number.isFinite(live) && live >= committed;
}
