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
export const encode = (db) => JSON.stringify({ version: 2, data: db });

function requireValid(value) {
  if (!value)
    throw new Error("Fichier invalide ou version non prise en charge.");
}
function record(v) {
  return v && typeof v === "object" && !Array.isArray(v);
}
export function decode(raw) {
  const parsed = JSON.parse(raw);
  requireValid(
    record(parsed) && (parsed.version === undefined || parsed.version === 2),
  );
  const db = parsed.version === 2 ? parsed.data : parsed;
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
    requireValid(state.level <= 7 && state.errors <= state.attempts);
  }
  return db;
}
export function load(defaults) {
  const notice = document.querySelector("#storageNotice");
  try {
    snapshot = localStorage.getItem(current);
    if (snapshot !== null) return decode(snapshot);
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
