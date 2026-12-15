const current = "verso-v2",
  backup = "verso-v2-backup",
  legacy = "verso-v1";
let snapshot,
  blocked = false;
export const lines = (p) =>
  p.text
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
export const encode = (db) => JSON.stringify({ version: 3, data: db });

function requireValid(value) {
  if (!value)
    throw new Error("Fichier invalide ou version non prise en charge.");
}
function record(v) {
  return v && typeof v === "object" && !Array.isArray(v);
}
function validateGuide(s, p) {
  const length = lines(p).length;
  const nat = (x) => Number.isSafeInteger(x) && x >= 0;
  const index = (x) => nat(x) && x < length;
  const unit = (id) =>
    typeof id === "string" &&
    id.startsWith(p.id + ":") &&
    /^\d+-\d+$/.test(id.split(":")[1]) &&
    id.split(":").length === 2;
  const task = (t) =>
    record(t) &&
    [
      "read",
      "words",
      "order",
      "gap",
      "initials",
      "next",
      "first",
      "pair",
      "stanza",
      "chain",
      "full",
      "test",
    ].includes(t.type) &&
    index(t.a) &&
    index(t.b) &&
    t.a <= t.b &&
    (t.tries === undefined || nat(t.tries)) &&
    (t.type !== "gap" || [20, 40, 60, 80].includes(t.percent));
  requireValid(
    record(s) &&
      s.version === 1 &&
      ["new", "known", "partial"].includes(s.choice) &&
      [5, 10, 15, 20].includes(s.minutes) &&
      nat(s.block) &&
      typeof s.finished === "boolean" &&
      typeof s.validated === "boolean" &&
      Array.isArray(s.queue) &&
      s.queue.every(task) &&
      (s.finished || s.queue.length) &&
      Array.isArray(s.history) &&
      s.history.every(
        (e) =>
          task(e) &&
          e.id === p.id + ":" + e.a + "-" + e.b &&
          (e.schedule === undefined ||
            (record(e.schedule) &&
              ["due", "level", "errors", "attempts"].every((field) =>
                nat(e.schedule[field]),
              ) &&
              e.schedule.level <= 7)) &&
          nat(e.at) &&
          nat(e.hint) &&
          e.hint <= 5 &&
          typeof e.ok === "boolean" &&
          typeof e.autonomous === "boolean",
      ) &&
      typeof s.draft === "string" &&
      nat(s.hint) &&
      s.hint <= 5 &&
      typeof s.reveal === "boolean" &&
      [s.order, s.hidden, s.picked, s.passed].every(
        (a) => Array.isArray(a) && a.every(nat) && new Set(a).size === a.length,
      ) &&
      s.picked.every((i) => s.order.includes(i)) &&
      (s.result === null ||
        (record(s.result) &&
          typeof s.result.ok === "boolean" &&
          Array.isArray(s.result.diff) &&
          s.result.diff.every(
            (d) =>
              record(d) &&
              typeof d.kind === "string" &&
              typeof d.word === "string",
          ))),
  );
  const r = s.summary;
  requireValid(
    record(r) &&
      nat(r.elapsed) &&
      [r.fresh, r.reviews].every((a) => Array.isArray(a) && a.every(index)) &&
      [r.success, r.missed].every((a) => Array.isArray(a) && a.every(unit)),
  );
}

export function decode(raw) {
  const parsed = JSON.parse(raw);
  requireValid(
    record(parsed) &&
      (parsed.version === undefined || [2, 3].includes(parsed.version)),
  );
  const db = parsed.version ? parsed.data : parsed;
  requireValid(
    record(db) &&
      Array.isArray(db.poems) &&
      db.poems.length &&
      record(db.progress),
  );
  if (db.favorites !== undefined)
    requireValid(
      Array.isArray(db.favorites) &&
        db.favorites.every(
          (id) => typeof id === "string" && /^[\w-]+$/.test(id),
        ) &&
        new Set(db.favorites).size === db.favorites.length,
    );
  if (db.preferences !== undefined) {
    const x = db.preferences;
    requireValid(
      record(x) &&
        [5, 10, 15, 20].includes(x.minutes) &&
        Number.isSafeInteger(x.limit) &&
        x.limit >= 0 &&
        Number.isInteger(x.retention) &&
        x.retention >= 85 &&
        x.retention <= 95 &&
        ["oral", "mental", "écrit"].includes(x.mode),
    );
  }
  const events = new Set();
  function unique(e) {
    requireValid(
      record(e) &&
        typeof e.id === "string" &&
        e.id &&
        !events.has(e.id) &&
        Number.isSafeInteger(e.at) &&
        [1, 2, 3, 4].includes(e.rating) &&
        record(e.context),
    );
    events.add(e.id);
  }
  const ids = new Map();
  for (const p of db.poems) {
    requireValid(
      record(p) &&
        typeof p.id === "string" &&
        /^[\w-]+$/.test(p.id) &&
        !ids.has(p.id) &&
        (p.archived === undefined || typeof p.archived === "boolean") &&
        typeof p.title === "string" &&
        p.title.trim() &&
        typeof p.author === "string" &&
        typeof p.text === "string" &&
        p.text.trim(),
    );
    if (p.source !== undefined)
      requireValid(
        typeof p.source === "string" && /^https?:\/\//i.test(p.source),
      );
    if (p.declared !== undefined)
      requireValid(["new", "known", "partial"].includes(p.declared));
    if (p.guide !== undefined) validateGuide(p.guide, p);
    if (p.controls !== undefined) {
      requireValid(Array.isArray(p.controls));
      for (const e of p.controls) {
        unique(e);
        requireValid(
          /^\d+-\d+$/.test(e.range) &&
            e.unit === p.id + ":" + e.range &&
            record(e.schedule) &&
            ["due", "level", "attempts", "errors"].every((k) =>
              Number.isSafeInteger(e.schedule[k]),
            ),
        );
      }
    }
    ids.set(p.id, lines(p).length);
  }
  requireValid(ids.has(db.selected));
  for (const [key, state] of Object.entries(db.progress)) {
    const [id, index] = key.split(":");
    requireValid(
      ids.has(id) &&
        key === id + ":" + Number(index) &&
        Number.isInteger(+index) &&
        +index >= 0 &&
        +index < ids.get(id) &&
        record(state),
    );
    for (const field of ["level", "due", "errors", "attempts"])
      requireValid(Number.isSafeInteger(state[field]) && state[field] >= 0);
    if (state.card !== undefined || state.events !== undefined) {
      const c = state.card;
      requireValid(
        record(c) &&
          Array.isArray(state.events) &&
          state.events.length === c.reps &&
          c.reps > 0 &&
          [1, 2, 3].includes(c.state) &&
          Date.parse(c.due) === state.due &&
          Date.parse(c.last_review) === state.events.at(-1)?.at &&
          [
            "stability",
            "difficulty",
            "elapsed_days",
            "scheduled_days",
            "learning_steps",
            "lapses",
          ].every((k) => Number.isFinite(c[k]) && c[k] >= 0),
      );
      for (const e of state.events) {
        unique(e);
        requireValid(
          e.unit === key &&
            record(e.log) &&
            e.log.rating === e.rating &&
            typeof e.algorithm === "string" &&
            Number.isInteger(e.retention) &&
            e.retention >= 85 &&
            e.retention <= 95,
        );
      }
    }
    requireValid(state.level <= 7 && state.errors <= state.attempts);
  }
  return db;
}
export function load(defaults) {
  const notice = document.querySelector("#storageNotice");
  try {
    snapshot = localStorage.getItem(current);
    if (snapshot !== null) {
      const db = decode(snapshot);
      if (JSON.parse(snapshot).version !== 3) {
        try {
          if (localStorage.getItem("verso-before-fsrs") === null)
            localStorage.setItem("verso-before-fsrs", snapshot);
          persist(db);
        } catch (e) {
          blocked = true;
          notice.textContent =
            "Migration suspendue. Exporte ta bibliothèque avant de quitter.";
        }
      }
      return db;
    }
    const raw = localStorage.getItem(backup) ?? localStorage.getItem(legacy);
    if (raw !== null) defaults = decode(raw);
    if (defaults) persist(defaults);
  } catch {
    blocked = true;
    notice.textContent =
      "Sauvegarde indisponible ou illisible. Exporte tes changements avant de quitter.";
    for (const key of [backup, legacy]) {
      try {
        const copy = decode(localStorage.getItem(key));
        notice.textContent =
          "Copie antérieure récupérée en lecture seule. Exporte tes données avant de quitter.";
        return copy;
      } catch {}
    }
  }
  return defaults;
}
export function persist(db, restore = false) {
  if (blocked && !restore)
    throw new Error(
      "Écriture suspendue. Exporte tes données avant de quitter.",
    );
  try {
    if (localStorage.getItem(current) !== snapshot) throw new Error("conflict");
    const next = encode(db);
    if (snapshot === next) return;
    if (snapshot !== null && !blocked) localStorage.setItem(backup, snapshot);
    localStorage.setItem(current, next);
    snapshot = next;
    blocked = false;
  } catch (e) {
    throw new Error(
      e.message === "conflict"
        ? "Données modifiées ailleurs. Exporte cette session puis recharge la page."
        : "Échec de la sauvegarde locale. Exporte tes données avant de quitter.",
    );
  }
}
