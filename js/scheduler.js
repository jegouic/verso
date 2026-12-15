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

// schedule above is retained for pedagogical ranges only.
import { fsrs, createEmptyCard } from "./vendor/ts-fsrs-5.2.3.js";
export const algorithm = "ts-fsrs@5.2.3/default";
const engines = new Map();
function engine(retention = 90) {
  if (!engines.has(retention))
    engines.set(retention, fsrs({ request_retention: retention / 100 }));
  return engines.get(retention);
}
export function preview(old, now, retention) {
  const date = new Date(now);
  return engine(retention).repeat(old?.card ?? createEmptyCard(date), date);
}
export function probability(old, now) {
  return old?.card
    ? engine().get_retrievability(old.card, new Date(now), false)
    : null;
}
export function evaluate(
  old,
  unit,
  rating,
  now,
  context,
  retention = 90,
  id = crypto.randomUUID(),
) {
  if (old?.events?.some((e) => e.id === id)) return old;
  if (context.hints || context.incorrect) rating = 1;
  const { card, log } = preview(old, now, retention)[rating];
  const event = {
    id,
    unit,
    at: now,
    rating,
    context,
    retention,
    algorithm,
    first: !old?.attempts,
    log: JSON.parse(JSON.stringify(log)),
  };
  return {
    ...old,
    level: Math.min(
      7,
      Math.max(
        0,
        (old?.level ?? 0) + (rating === 1 ? -1 : rating === 4 ? 2 : 1),
      ),
    ),
    attempts: (old?.attempts ?? 0) + 1,
    errors: (old?.errors ?? 0) + Number(rating === 1),
    due: +card.due,
    card: JSON.parse(JSON.stringify(card)),
    events: [...(old?.events ?? []), event],
  };
}
