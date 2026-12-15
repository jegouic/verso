import { lines } from "./storage.js";
import { schedule, evaluate } from "./scheduler.js";
import { compare } from "./correction.js";

export const rules = {
  masks: [20, 40, 60, 80],
  delay: 2,
  easeAfter: 2,
  durations: [5, 10, 15, 20],
};
export const titles = {
  read: "Lis ce passage à voix haute",
  words: "Remets les mots en ordre",
  order: "Retrouve l’ordre des vers",
  gap: "Écris les mots manquants dans l’ordre",
  initials: "Retrouve le texte avec les initiales",
  next: "Quel vers vient ensuite ?",
  first: "Retrouve le premier vers",
  pair: "Enchaîne ces deux vers",
  stanza: "Récite la strophe",
  chain: "Relie les strophes depuis le début",
  full: "Récite le poème en entier",
  test: "Que connais-tu de cette strophe ?",
};
const assisted = ["read", "gap", "words", "order", "initials"];
const task = (type, a, b = a, extra = {}) => ({ type, a, b, ...extra });
export function blocks(p) {
  let i = 0;
  return p.text
    .trim()
    .split(/\r?\n(?:[ \t]*\r?\n)+/)
    .map((s) => {
      const a = i;
      i += lines({ text: s }).length;
      return { a, b: i - 1 };
    });
}
export function passage(p, t) {
  const ls = lines(p),
    starts = new Set(blocks(p).map((s) => s.a));
  return ls
    .slice(t.a, t.b + 1)
    .map((l, i) => (i && starts.has(t.a + i) ? "\n" : "") + l)
    .join("\n");
}
export const initialLetters = (s) =>
  s.replace(/[\p{L}\p{N}]+/gu, (w) => w[0] + "…");
export function clue(s, h) {
  const w = s.match(/[\p{L}\p{N}]+/u)?.[0] || s;
  return [
    "",
    w[0],
    w,
    initialLetters(s),
    s.replace(/[\p{L}\p{N}]+/gu, (v, i) => (i < s.length / 2 ? v : "…")),
    s,
  ][h];
}
function shuffled(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.every((x, i) => items[i] === x))
    arr.push(arr.shift());
  return arr;
}
export function prompt(p, s) {
  const t = s.queue[0],
    text = passage(p, t);
  const items = t.type === "order" ? lines({ text }) : text.split(/\s+/);
  const expected = [],
    hidden = new Set(s.hidden);
  let i = 0;
  const mask = text.replace(/[\p{L}\p{N}]+/gu, (w) => {
    if (!hidden.has(i++)) return w;
    expected.push(w);
    return "____";
  });
  return {
    text,
    items,
    mask,
    answer: t.type === "gap" ? expected.join(" ") : text,
  };
}
function prepare(p, s) {
  const t = s.queue[0];
  Object.assign(s, {
    draft: "",
    picked: [],
    hint: 0,
    result: null,
    reveal: false,
    hidden: [],
    order: [],
  });
  if (!t) return;
  const { text, items } = prompt(p, s);
  if (["words", "order"].includes(t.type))
    s.order = shuffled(items.map((_, i) => i));
  if (t.type === "gap") {
    const words = text.match(/[\p{L}\p{N}]+/gu) || [];
    const indices = shuffled(words.map((_, i) => i));
    if (t.percent === rules.masks[0] && !t.tries)
      indices.sort((a, b) => words[b].length - words[a].length);
    s.hidden = indices.slice(
      0,
      Math.max(1, Math.round((words.length * t.percent) / 100)),
    );
  }
}
function lesson(p, s) {
  const parts = blocks(p),
    ls = lines(p);
  const q = s.queue;
  while (s.block < parts.length) {
    const k = s.block++,
      { a, b } = parts[k];
    if (!s.passed.includes(k)) {
      q.push(task("read", a, b));
      if (b > a) q.push(task("order", a, b));
      for (let i = a; i <= b; i++) {
        if (ls[i].split(/\s+/).length > 1) q.push(task("words", i));
        for (const percent of rules.masks)
          q.push(task("gap", i, i, { percent }));
        q.push(task("initials", i), task(i === a ? "first" : "next", i));
        if (i === a && a) q.push(task("next", i));
        if (i > a) q.push(task("pair", i - 1, i));
      }
      q.push(task("stanza", a, b));
    } else if (a) q.push(task("next", a));
    if (k && k < parts.length - 1) q.push(task("chain", 0, b));
    if (q.length) return;
  }
  q.push(task("full", 0, lines(p).length - 1));
}
// Rebuild counters from dated events, keeping only one source of truth.
export function units(p) {
  const result = new Map();
  for (const event of p.guide?.history || []) {
    const unit = result.get(event.id) || {
      a: event.a,
      b: event.b,
      correct: 0,
      errors: 0,
      independent: 0,
    };
    if (event.ok) unit.correct++;
    else unit.errors++;
    if (event.autonomous) unit.independent++;
    unit.last = event;
    if (event.schedule) {
      unit.schedule = event.schedule;
      unit.scheduledAt = event.at;
      unit.type = event.type === "test" ? "stanza" : event.type;
    }
    result.set(event.id, unit);
  }
  return [...result.values()];
}

// Shared by guided and quick sessions. A later control supersedes a guide date.
export function rangeSchedule(p, a, b, guided) {
  const last = p.controls?.findLast((e) => e.range === a + "-" + b);
  return last && last.at >= (guided?.scheduledAt ?? 0)
    ? last.schedule
    : guided?.schedule;
}
function dueTasks(p, progress, now) {
  const reviews = [];
  for (const u of units(p)) {
    if (
      u.a < u.b &&
      rangeSchedule(p, u.a, u.b, u)?.due <= now &&
      u.type !== "full"
    )
      reviews.push(task(u.type, u.a, u.b, { review: true }));
  }
  lines(p).forEach((_, i) => {
    const state = progress[p.id + ":" + i];
    if (
      state?.attempts &&
      state.due <= now &&
      !reviews.some((t) => t.a <= i && i <= t.b)
    )
      reviews.push(task(i ? "next" : "first", i, i, { review: true }));
  });
  return reviews;
}
export function startGuide(p, choice, minutes, progress, now = Date.now()) {
  const s = (p.guide ??= { version: 1, choice, history: [], validated: false });
  s.minutes = minutes;
  if (!s.queue?.length) {
    s.block = 0;
    s.passed = [];
    s.queue = [];
    s.choice = choice;
    if (choice === "known" || s.validated)
      s.queue.push(
        task("full", 0, lines(p).length - 1, { placement: !s.validated }),
      );
    else if (choice === "partial")
      s.queue = blocks(p).map(({ a, b }) => task("test", a, b));
    else lesson(p, s);
    prepare(p, s);
  }
  // Preserve a partially answered exercise on resume.
  if (!s.summary || s.finished) {
    s.summary = { elapsed: 0, fresh: [], success: [], missed: [], reviews: [] };
    s.finished = false;
    const reviews = dueTasks(p, progress, now).filter(
      (r) => !s.queue.some((t) => t.a === r.a && t.b === r.b && t.review),
    );
    if (reviews.length) {
      s.queue.unshift(...reviews);
      prepare(p, s);
    }
  }
  return s;
}
export function assess(p, progress, oral, now = Date.now(), retention = 90) {
  const s = p.guide,
    t = s.queue[0],
    summary = s.summary;
  if (s.result || s.finished) return;
  const { answer, items } = prompt(p, s);
  const sorting = ["order", "words"].includes(t.type);
  const response = sorting ? s.picked.map((i) => items[i]).join(" ") : s.draft;
  let { ok, diff } =
    oral === undefined ? compare(answer, response) : { ok: oral, diff: [] };
  if (
    sorting &&
    (s.picked.length !== items.length ||
      s.picked.some((v, i) => items[v] !== items[i]))
  )
    ok = false;
  const free = !assisted.includes(t.type) && !s.hint;
  const success = ok && free;
  const id = p.id + ":" + t.a + "-" + t.b;
  const previous = s.history.findLast((e) => e.id === id && e.schedule);
  const event = {
    id,
    ...t,
    at: now,
    ok,
    hint: s.hint,
    autonomous: success,
    oral: oral !== undefined,
  };
  if (!assisted.includes(t.type)) {
    const old = rangeSchedule(p, t.a, t.b, {
      scheduledAt: previous?.at,
      schedule: previous?.schedule,
    }) || {
      level: 0,
      errors: 0,
      attempts: 0,
      due: 0,
    };
    event.schedule =
      success && old.due > now
        ? old
        : schedule(old, success ? 2 : 0, !success, now);
  }
  s.history.push(event);
  const context = {
    type: t.type,
    range: id,
    mode: event.oral ? "oral" : "écrit",
    hints: s.hint,
    incorrect: !ok,
  };
  s.result = { ok, diff, success };
  const remember = (arr, x) => {
    if (!arr.includes(x)) arr.push(x);
  };
  const missed =
    !ok && !assisted.includes(t.type) && diff.length
      ? difficultLine(p, t, diff)
      : null;
  for (let i = t.a; i <= t.b; i++) {
    const key = p.id + ":" + i,
      old = progress[key] || { attempts: 0, errors: 0, level: 0, due: 0 };
    if (
      !old.attempts &&
      !s.history.some((e) => e !== event && e.a <= i && i <= e.b)
    )
      remember(summary.fresh, i);
    if (success && (!old.attempts || old.due <= now)) {
      progress[key] = evaluate(old, key, 3, now, context, retention);
      if (old.attempts && old.level > 0) remember(summary.reviews, i);
    } else if (
      !assisted.includes(t.type) &&
      !success &&
      (t.a === t.b || i === missed)
    ) {
      progress[key] = evaluate(old, key, 1, now, context, retention);
    }
  }
  if (success) {
    remember(summary.success, id);
    summary.missed = summary.missed.filter((x) => x !== id);
    if (t.type === "full") s.validated = true;
    if (t.type === "test")
      s.passed.push(blocks(p).findIndex((b) => b.a === t.a));
  } else if (!ok || s.hint) {
    remember(summary.missed, id);
    summary.success = summary.success.filter((x) => x !== id);
  }
}
// Map an alignment error to its original line without changing the saved poem.
function difficultLine(p, t, diff) {
  const issue = diff.find((d) => d.kind !== "Coquille");
  if (!issue) return t.a;
  let cursor = 0;
  const ls = lines(p);
  for (let i = t.a; i <= t.b; i++) {
    cursor += (ls[i].normalize("NFC").match(/[\p{L}\p{N}]+/gu) || []).length;
    if (issue.i < cursor) return i;
  }
  return t.b;
}
export function advance(p) {
  const s = p.guide,
    q = s.queue,
    t = q.shift();
  const failed = s.result && (!s.result.ok || s.hint);
  if (
    !failed &&
    t.type === "gap" &&
    t.percent === rules.masks[1] &&
    s.history.slice(-2).every((e) => e.ok && !e.hint && e.type === "gap") &&
    q[0]?.percent === rules.masks[2]
  ) {
    // Two fluent completions allow a jump to the most demanding mask.
    q.shift();
  }
  if (failed && t.placement) {
    q.push(...blocks(p).map(({ a, b }) => task("test", a, b)));
  } else if (failed && t.type !== "test") {
    const retry = { ...t, tries: (t.tries || 0) + 1 };
    const bridge = [];
    if (t.b > t.a && !assisted.includes(t.type) && s.result.diff.length) {
      const i = difficultLine(p, t, s.result.diff);
      bridge.push(
        task("initials", i, i, { support: true }),
        task(i ? "next" : "first", i),
      );
    }
    if (!bridge.length && (retry.tries >= rules.easeAfter || !q.length))
      bridge.push(
        assisted.includes(t.type)
          ? task("read", t.a, t.b, { support: true })
          : task("initials", t.a, t.b, { support: true }),
      );
    if (!t.support) {
      const barrier = q.findIndex((x) =>
        ["stanza", "chain", "full"].includes(x.type),
      );
      const delay = Math.min(rules.delay, barrier < 0 ? q.length : barrier);
      if (!delay && !bridge.length)
        bridge.push(
          task("gap", t.a, t.a, { percent: rules.masks[0], support: true }),
        );
      q.splice(delay, 0, ...bridge, retry);
    }
  }
  if (!q.length && t.type !== "full") lesson(p, s);
  prepare(p, s);
  s.finished = !q.length || s.summary.elapsed >= s.minutes * 60000;
}
