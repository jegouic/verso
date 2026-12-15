const tokens = (s) => s.normalize("NFC").match(/[\p{L}\p{N}]+/gu) || [];
const fold = (s) =>
  s
    .toLowerCase()
    .replaceAll("œ", "oe")
    .replaceAll("æ", "ae")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");

// Restrict fuzzy matches to adjacent transpositions and doubled letters.
function typo(a, b) {
  if (Math.min(a.length, b.length) < 5) return false;
  if (a.length !== b.length) {
    if (a.length < b.length) return typo(b, a);
    return (
      a.length === b.length + 1 &&
      [...a].some(
        (c, i) => c === a[i + 1] && a.slice(0, i) + a.slice(i + 1) === b,
      )
    );
  }
  const i = [...a].findIndex((c, j) => c !== b[j]);
  return (
    i >= 0 &&
    a.slice(i, i + 2) === b[i + 1] + b[i] &&
    a.slice(i + 2) === b.slice(i + 2)
  );
}

export function compare(original, answer) {
  const x = tokens(original),
    y = tokens(answer),
    a = x.map(fold),
    b = y.map(fold);
  const changes = [];
  // Align exact words first. Bound memory on unusually long private texts.
  let i = 0,
    j = 0;
  const n = a.length,
    m = b.length;
  const width = m + 1;
  const table =
    (n + 1) * width <= 4000000 ? new Uint32Array((n + 1) * width) : null;
  if (table)
    for (let r = n - 1; r >= 0; r--)
      for (let c = m - 1; c >= 0; c--) {
        const k = r * width + c;
        table[k] =
          a[r] === b[c]
            ? 1 + table[k + width + 1]
            : Math.max(table[k + width], table[k + 1]);
      }
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    const k = i * width + j;
    if (
      j === m ||
      (i < n && (table ? table[k + width] >= table[k + 1] : b[j] === a[i + 1]))
    )
      changes.push({ kind: "Manquant", word: x[i], i: i++, j });
    else changes.push({ kind: "En trop", word: y[j], i, j: j++ });
  }
  const extras = changes.filter((d) => d.kind === "En trop");
  for (const d of changes)
    if (d.kind === "Manquant") {
      const e = extras.find((e) => e.kind && a[d.i] === b[e.j]);
      if (e) {
        e.kind = null;
        d.kind = "Mal placé";
      }
    }
  for (const d of changes)
    if (d.kind === "Manquant") {
      const e = extras.find((e) => e.kind && e.j === d.j);
      if (e) {
        e.kind = null;
        d.kind = typo(a[d.i], b[e.j]) ? "Coquille" : "Incorrect";
        d.word = e.word + " → " + d.word;
        d.j++;
        for (const other of changes)
          if (other.i > d.i && other.j === d.j - 1 && other.kind === "Manquant")
            other.j++;
      }
    }
  const diff = changes.filter((d) => d.kind);
  return { ok: diff.every((d) => d.kind === "Coquille"), diff };
}
