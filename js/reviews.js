import { lines } from "./storage.js";
import { blocks, units, rangeSchedule } from "./learning.js";
import { probability } from "./scheduler.js";

export const defaults = { minutes: 10, limit: 5, retention: 90, mode: "oral" };
export function day(now, offset = 0) {
  const d = new Date(now);
  return +new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset);
}
export function plan(db, now, scope = "all") {
  const prefs = db.preferences ?? defaults;
  const tasks = [];
  let remaining = prefs.limit;
  for (const x of Object.values(db.progress))
    if (x.events?.[0]?.first && x.events[0].at >= day(now)) remaining--;
  for (const p of db.poems) {
    if (p.archived || (scope !== "all" && scope !== "hard" && p.id !== scope))
      continue;
    const states = lines(p).map((_, i) => db.progress[p.id + ":" + i]);
    states.forEach((x, i) => {
      if (scope === "hard" && !(x?.errors || x?.card?.difficulty >= 7)) return;
      const fresh = !x?.attempts;
      tasks.push({
        p,
        i,
        fresh,
        due: fresh ? Infinity : x.due,
        rank: fresh
          ? 3
          : x.card?.state === 3
            ? -1
            : x.card?.state === 1
              ? 0
              : 1,
        risk: 1 - (probability(x, now) ?? 0.5),
        seconds: 25,
      });
    });
    if (scope === "hard") continue;
    const ranges = blocks(p).concat({ a: 0, b: states.length - 1 });
    const seen = new Set();
    const history = units(p);
    for (const { a, b } of ranges) {
      const range = a + "-" + b;
      if (a === b || seen.has(range)) continue;
      seen.add(range);
      const subset = states.slice(a, b + 1);
      const control = rangeSchedule(
        p,
        a,
        b,
        history.find((u) => u.a === a && u.b === b),
      );
      if (!control && !subset.every((x) => x?.level >= 2)) continue;
      // Anchor the first check to actual recalls, independently of changing line due dates.
      const firstCheck = () =>
        Math.max(
          ...subset.map((x) => {
            const second = x.events?.filter((e) => e.rating > 1)[1];
            return second ? second.at + 86400000 : x.due;
          }),
        );
      tasks.push({
        p,
        i: a,
        b,
        range,
        rank: 2,
        risk: 0,
        seconds: 10 * (b - a + 1) + 15,
        due: control?.due ?? firstCheck(),
        control,
      });
    }
  }
  const due = tasks
    .filter((t) => t.due <= now)
    .sort(
      (a, b) => a.rank - b.rank || b.risk - a.risk + (a.due - b.due) / 86400000,
    );
  const late = due.filter((t) => t.due < day(now)).length;
  const fresh = tasks.filter((t) => t.fresh);
  const queue = [];
  let seconds = 0;
  for (const t of due.concat(fresh.slice(0, Math.max(0, remaining - late)))) {
    if (seconds >= prefs.minutes * 60) break;
    queue.push(t);
    seconds += t.seconds;
  }
  const forecast = (n) =>
    tasks.filter((t) => t.due > now && t.due < day(now, n + 1)).length;
  return { queue, due, late, fresh, seconds, forecast };
}
