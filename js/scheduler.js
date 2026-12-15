const intervals = [1, 3, 7, 14, 30, 60, 120];
export function schedule(old, g, failed, now = Date.now()) {
  let level = old.level,
    minutes = 10;
  if (g === 0) {
    level = Math.max(0, level - 1);
  } else if (g === 1) {
    minutes = 1440;
  } else {
    level = Math.min(intervals.length, level + (g === 3 ? 2 : 1));
    minutes = intervals[Math.max(0, level - 1)] * 1440;
  }
  return {
    level,
    due: now + minutes * 60000,
    errors: old.errors + (failed ? 1 : 0),
    attempts: old.attempts + 1,
  };
}
