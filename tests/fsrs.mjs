import test from "node:test";
import assert from "node:assert/strict";
import { fsrs, createEmptyCard } from "../js/vendor/ts-fsrs-5.2.3.js";
import { evaluate, preview, probability } from "../js/scheduler.js";
import { decode, encode } from "../js/storage.js";
import { plan, day } from "../js/reviews.js";
const now = Date.UTC(2026, 1, 1, 12),
  unit = "p:0",
  context = { mode: "oral", hints: 0 };
const db = () => ({
  poems: [{ id: "p", title: "Vers", author: "", text: "A\nB\n\nC" }],
  selected: "p",
  progress: {},
});
test("Quatre notes, apprentissage, retard, oubli et reprise sur plusieurs mois", () => {
  for (const retention of [85, 90, 95]) {
    const engine = fsrs({ request_retention: retention / 100 });
    let state,
      date = now,
      card = createEmptyCard(new Date(date));
    for (const [rating, late] of [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [3, 14],
      [1, 60],
      [3, 0],
      [4, 90],
    ]) {
      date = +card.due + late * 86400000;
      const expected = engine.next(card, new Date(date), rating);
      assert.equal(
        +preview(state, date, retention)[rating].card.due,
        +expected.card.due,
      );
      state = evaluate(state, unit, rating, date, context, retention);
      card = expected.card;
      assert.deepEqual(state.card, JSON.parse(JSON.stringify(card)));
      assert.equal(
        probability(state, date),
        engine.get_retrievability(card, new Date(date), false),
      );
    }
    assert(state.card.lapses > 0);
    const data = db();
    data.progress[unit] = state;
    assert.deepEqual(decode(encode(data)), data);
    state.events.push(state.events[0]);
    assert.throws(() => decode(encode(data)));
  }
});
test("Aide, réponse incorrecte et double validation", () => {
  for (const extra of [{ hints: 1 }, { incorrect: true }]) {
    const x = evaluate(null, unit, 4, now, { ...context, ...extra }, 90, "a");
    assert.equal(x.events[0].rating, 1);
    assert.equal(evaluate(x, unit, 3, now, context, 90, "a"), x);
  }
});
test("Migration sans historique inventé, échéances et quota quotidien", () => {
  const data = db();
  data.progress["p:1"] = {
    attempts: 1,
    level: 1,
    errors: 0,
    due: now - 86400000,
  };
  const copy = decode(JSON.stringify({ version: 2, data }));
  assert.deepEqual(copy, data);
  assert.deepEqual(decode(encode(copy)), data);
  copy.progress[unit] = evaluate(null, unit, 1, now, context);
  copy.preferences = { minutes: 5, limit: 1, retention: 90, mode: "oral" };
  assert.equal(plan(copy, now).queue.length, 1);
  const x = plan(copy, copy.progress[unit].due);
  assert.deepEqual(
    x.queue.map((t) => t.i),
    [0, 1],
  );
  assert.equal(x.late, 1);
  assert.equal(plan(copy, now, "hard").queue.length, 0);
  assert.equal(plan(copy, now).forecast(7), 1);
});
test("Minuit local, changement d’heure et fuseau", () => {
  const tz = process.env.TZ;
  try {
    for (const [zone, m, d, h] of [
      ["Europe/Paris", 2, 29, 23],
      ["Europe/Paris", 9, 25, 25],
      ["Asia/Tokyo", 2, 29, 24],
    ]) {
      process.env.TZ = zone;
      const date = new Date(2026, m, d, 12);
      assert.equal(day(date, 1) - day(date), h * 3600000);
    }
  } finally {
    if (tz) process.env.TZ = tz;
    else delete process.env.TZ;
  }
});
test("Strophe et intégrale distinctes, sans carte de transition en double", () => {
  const data = db();
  for (let i = 0; i < 3; i++) {
    const k = "p:" + i;
    const first = evaluate(null, k, 3, now, context);
    data.progress[k] = evaluate(first, k, 3, first.due, context);
  }
  const at = data.progress[unit].events[1].at + 86400000;
  assert.deepEqual(
    plan(data, at)
      .due.filter((t) => t.range)
      .map((t) => t.range),
    ["0-1", "0-2"],
  );
  data.poems[0].controls = [
    { range: "0-1", at, schedule: { due: at + 86400000 } },
  ];
  assert.deepEqual(
    plan(data, at)
      .due.filter((t) => t.range)
      .map((t) => t.range),
    ["0-2"],
  );
  assert.equal(Object.keys(data.progress).length, 3);
});
