import assert from "node:assert/strict";
import { test } from "node:test";
import {
  startGuide,
  advance,
  assess,
  prompt,
  initialLetters,
  clue,
} from "../js/learning.js";
import { encode, decode } from "../js/storage.js";
import { compare } from "../js/correction.js";

function fixture(
  text = "Dans le ciel\nLes oiseaux",
  choice = "new",
  progress = {},
) {
  const p = { id: "test", title: "Essai", author: "", text };
  const s = startGuide(p, choice, 5, progress, 1000);
  const db = { poems: [p], selected: p.id, progress };
  function check() {
    assert.deepEqual(decode(encode(db)), db);
  }
  function step(ok = true) {
    const t = s.queue[0];
    if (t.type !== "read") {
      const { answer, items } = prompt(p, s);
      s.draft = ok ? answer : "non";
      if (s.order.length && ok) s.picked = items.map((_, i) => i);
      assess(p, progress, undefined, 1000);
      assert.equal(s.result.ok, ok);
      check();
    }
    advance(p);
    check();
  }
  return { p, s, progress, step, check, db };
}
test("Correction et typographie", () => {
  assert(compare("L’aube, au cœur !", "l'AUBE au coeur").ok);
  assert(compare("mémoire", "mémiore").ok);
  for (const [input, kind] of [
    ["le soir", "Manquant"],
    ["le soir bleu", "Mal placé"],
    ["le bleu matin", "Incorrect"],
    ["le beau bleu soir", "En trop"],
  ]) {
    const r = compare("le bleu soir", input);
    assert(!r.ok);
    assert.equal(r.diff[0].kind, kind);
  }
  assert.equal(initialLetters("L’aube, ici !"), "L…’a…, i… !");
  assert.equal(clue("Un jour", 2), "Un");
});
for (const text of [
  "Dans le ciel\nLes oiseaux",
  "Le jour\nLe soir\n\nLa nuit\n\nLe matin",
]) {
  test("Parcours complet " + text.split("\n").length, () => {
    const { s, step, progress } = fixture(text);
    for (let i = 0; i < 150 && !s.finished; i++) step();
    assert(s.finished && s.validated);
    assert.equal(s.history.at(-1).type, "full");
    assert(Object.values(progress).every((x) => x.level === 1));
    assert.equal(Object.keys(progress).length, text.split(/\n+/).length);
    if (text.includes("\n\n")) {
      assert(s.history.some((e) => e.type === "next" && e.a === 2));
      assert(s.history.some((e) => e.type === "chain" && e.b === 2));
    }
  });
}
test("Placement et reprise de la correction", () => {
  const { s, step, progress } = fixture("Un\n\nDeux", "partial");
  step();
  step(false);
  assert.equal(s.queue[0].a, 1);
  assert.equal(s.queue[0].type, "read");
  assert.equal(progress["test:0"].level, 1);
  const known = fixture("Un\n\nDeux", "known");
  known.step();
  assert(known.s.validated && known.s.finished);
});
test("Aucune validation après révélation", () => {
  const { s, step, progress } = fixture("Un jour", "known");
  s.hint = 5;
  step();
  assert(!s.validated);
  assert.equal(progress["test:0"].level, 0);
  assert.equal(s.queue[0].type, "test");
  assert.equal(s.history[0].hint, 5);
});
test("Erreurs répétées et aide temporaire", () => {
  const { s, step } = fixture("Un jour");
  step();
  step(false);
  assert.equal(s.queue[2].type, "words");
  step();
  step();
  step(false);
  assert(s.queue.some((t) => t.support && t.type === "read"));
  assert(!s.validated);
});
test("Révision prioritaire, brouillon et sauvegarde invalide", () => {
  const { p, s, progress, db, check } = fixture("Un jour", "new", {
    "test:0": { level: 1, attempts: 1, errors: 0, due: 50 },
  });
  assert(s.queue[0].review);
  s.draft = "Un";
  s.hint = 2;
  check();
  assert.equal(startGuide(p, "new", 10, progress).draft, "Un");
  s.queue[0].b = 9;
  assert.throws(() => decode(encode(db)));
});
test("Fin à la durée cible puis reprise", () => {
  const { p, s, progress, step } = fixture();
  s.summary.elapsed = 300000;
  step();
  assert(s.finished);
  const next = s.queue[0];
  startGuide(p, "new", 5, progress);
  assert.equal(s.queue[0], next);
  assert(!s.finished);
});
test("Révision de strophe avant le nouveau passage", () => {
  const { p, s, progress, step } = fixture("Un\nDeux\n\nTrois");
  while (s.queue[0].type !== "stanza") step();
  s.summary.elapsed = 300000;
  step();
  startGuide(p, "new", 5, progress, 1000 + 86400000);
  assert(s.queue[0].review);
  assert.equal(s.queue[0].b, 1);
});
test("Une omission en fin de texte cible le vers concerné", () => {
  const { p, s, progress, step } = fixture("Le soir\nLa lune");
  while (s.queue[0].type !== "full") step();
  s.draft = "Le soir La";
  assess(p, progress);
  advance(p);
  assert.equal(s.queue[0].a, 1);
  assert.equal(s.queue[1].type, "next");
  assert.equal(s.queue.at(-1).type, "full");
  assert(!s.validated);
});
