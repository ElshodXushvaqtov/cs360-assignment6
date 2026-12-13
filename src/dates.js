const MS_PER_HOUR = 3600000;

/**
 * Whole hours elapsed between two timestamps, never negative.
 * Returns NaN when either timestamp cannot be parsed.
 */
export function elapsedHours(fromText, toText) {
  const from = new Date(fromText);
  const to = new Date(toText);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return Number.NaN;
  }

  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / MS_PER_HOUR));
}
