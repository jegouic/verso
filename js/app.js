import {
  units,
  rangeSchedule,
  rules,
  titles,
  blocks,
  prompt,
  clue,
  initialLetters,
  startGuide,
  assess,
  advance,
} from "./learning.js";
import { initial, catalogue } from "./poems.js";
import { defaults, plan } from "./reviews.js";
import { schedule, preview, evaluate, probability } from "./scheduler.js";
import { load, persist, decode, encode, lines } from "./storage.js";
let db = load(initial && { poems: initial, progress: {}, selected: "hugo" });
if (!db) {
  document.querySelector("#personal").innerHTML =
    '<p role="alert">Poèmes indisponibles. Vérifie ta connexion puis <a href="./">réessaie</a>.</p>';
  for (const id of ["daily", "settings", "backup"])
    document.getElementById(id).disabled = true;
}

function initialize() {
  render();
  bindControls();
  bindBackup();
  window.addEventListener("hashchange", route);
  route();
}
function save() {
  try {
    persist(db);
    document.querySelector("#storageNotice").textContent = "";
  } catch (e) {
    document.querySelector("#storageNotice").textContent = e.message;
  }
}
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const key = (p, i) => p.id + ":" + i;
const info = (p, i) =>
  db.progress[key(p, i)] || { level: 0, due: 0, errors: 0, attempts: 0 };
const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
let mode = "read",
  session = null,
  step = 0,
  hints = 0,
  checked = false,
  shown = false,
  correct = false;
const isProse = (p) => p.form === "prose";
const unit = (p) => (isProse(p) ? "passage" : "vers");
const proseHTML = (paragraphs) =>
  paragraphs.map((parts) => `<p>${esc(parts.join(" "))}</p>`).join("");

function selected() {
  return (
    db.poems.find((p) => !p.archived && p.id === db.selected) ||
    db.poems.find((p) => !p.archived)
  );
}
function due() {
  return db.poems
    .filter((p) => !p.archived)
    .flatMap((p) =>
      lines(p)
        .map((_, i) => ({ p, i }))
        .filter((c) => {
          const x = info(c.p, c.i);
          return x.attempts > 0 && x.due <= Date.now();
        }),
    );
}
function mastered(p) {
  return lines(p).filter((_, i) => info(p, i).level >= 3).length;
}
function renderSide() {
  const count = plan(db, Date.now()).due.length;
  $("dueCount").textContent = count ? " · " + count : "";
  const archived = db.poems.filter((p) => p.archived);
  const active = selected();
  $("library").innerHTML =
    '<div class="eyebrow">Mes poèmes</div>' +
    db.poems
      .filter((p) => !p.archived)
      .map((p) => {
        const n = lines(p).length,
          seen = lines(p).filter((_, i) => info(p, i).attempts > 0).length;
        return /* HTML */ `<div class="shelf-row">
          <button
            class="sideitem ${p === active ? "active" : ""}"
            data-poem="${esc(p.id)}"
          >
            <strong>${esc(p.title)}</strong
            ><span class="small">${esc(p.author || "Auteur inconnu")}</span>
            ${seen
              ? `<span class="reading">${seen}/${n} vers étudiés</span>`
              : ""}
          </button>
          <button
            class="archive-action"
            data-archive="${esc(p.id)}"
            aria-label="Archiver ${esc(p.title)}"
          >
            Archiver
          </button>
        </div>`;
      })
      .join("") +
    (archived.length
      ? `<details id="archives" ${active ? "" : "open"}>
      <summary>Poèmes archivés (${archived.length})</summary>
      ${archived
        .map(
          (p) => `<div class="shelf-row">
        <div><strong>${esc(p.title)}</strong><br><span class="small">${esc(p.author)}</span></div>
        <button class="archive-action" data-restore="${esc(p.id)}"
          aria-label="Restaurer ${esc(p.title)}">Restaurer</button></div>`,
        )
        .join("")}
    </details>`
      : "");
  for (const button of $("library").querySelectorAll(
    "[data-archive], [data-restore]",
  )) {
    button.onclick = () => {
      const { archive, restore } = button.dataset;
      const poem = db.poems.find((p) => p.id === (archive || restore));
      if (archive) {
        if (
          !confirm(
            `Archiver « ${poem.title} » ? Le poème quittera le répertoire actif et les révisions. Ta progression sera conservée.${session ? " La séance en cours sera interrompue." : ""}`,
          )
        )
          return;
        poem.archived = true;
        // La sauvegarde v2 exige un identifiant valide, même si tout est archivé.
        db.selected = selected()?.id || poem.id;
      } else {
        delete poem.archived;
        db.selected = poem.id;
        closeLibrary();
      }
      session = null;
      mode = "read";
      save();
      render();
    };
  }
  document.querySelectorAll("[data-poem]").forEach(
    (b) =>
      (b.onclick = () => {
        closeLibrary();
        db.selected = b.dataset.poem;
        mode = "read";
        session = null;
        save();
        render();
      }),
  );
  $("add").onclick = () => {
    closeLibrary();
    $("addDialog").showModal();
  };
}
function guideStats(p) {
  if (!p.guide) return "";
  const rows = units(p).map((u) => {
    const e = u.last;
    const scheduleState =
      u.a === u.b ? db.progress[key(p, u.a)] : rangeSchedule(p, u.a, u.b, u);
    const due = scheduleState
      ? new Date(scheduleState.due).toLocaleDateString("fr-FR")
      : "à définir";
    return `<p>Vers ${u.a + 1}${u.b === u.a ? "" : " à " + (u.b + 1)} · ${u.correct} réussite(s) dont ${u.independent} sans aide · ${u.errors} erreur(s)<br>
 Dernier essai le ${new Date(e.at).toLocaleDateString("fr-FR")} · ${e.hint ? "indice " + e.hint + "/5" : e.autonomous ? "sans aide" : "exercice guidé"} · Révision ${due}</p>`;
  });
  return `<details class="small"><summary>Suivi des passages</summary><p>${p.guide.validated ? "Récitation intégrale validée" : "Récitation intégrale à valider"}</p>${rows.join("")}</details>`;
}

function placementPicker(p, id = "placement") {
  return `<label for="${id}">Où en es-tu ?</label>
 <select id="${id}" class="field">
 <option value="new">Je découvre ce poème</option>
 <option value="partial" ${p.declared === "partial" ? "selected" : ""}>Je le connais partiellement</option>
 <option value="known" ${p.declared === "known" ? "selected" : ""}>Je le connais déjà par cœur</option></select>`;
}
function setupGuide(p) {
  const s = p.guide;
  const resume = s?.queue.length;
  return `<div class="guideSetup">
 <p id="context" class="small"></p>
 ${resume || s?.validated ? "" : placementPicker(p)}
 ${!resume && !s?.validated ? '<p class="small">Si tu connais déjà le texte, commence par un essai de mémoire. Seules tes réponses comptent.</p>' : ""}
 <div class="actions">
 <select class="btn" aria-label="Durée cible" id="minutes">${rules.durations.map((m) => `<option value="${m}" ${m === (s?.minutes || 5) ? "selected" : ""}>${m} min</option>`).join("")}</select>
 <button class="btn primary" id="guide">${resume ? "Reprendre la séance" : s?.validated ? "Réciter en entier" : "Apprendre"}</button></div>
 ${s?.validated ? "<p>Récitation intégrale validée sans indice.</p>" : ""}
 </div>`;
}
let lastTick = 0;
function tick() {
  const now = Date.now();
  if (mode === "guide" && !session && !$("personal").hidden && $("pause")) {
    if (lastTick)
      selected().guide.summary.elapsed += Math.max(0, now - lastTick);
    save();
  }
  lastTick = document.hidden ? 0 : now;
}
document.addEventListener("visibilitychange", tick);
window.addEventListener("pagehide", tick);
setInterval(() => {
  if ($("pause") && !document.hidden) tick();
  const panel = $("preferences")?.closest(".memory");
  if (
    document.hidden ||
    !panel ||
    $("personal").hidden ||
    panel.querySelector("details[open], :focus")
  )
    return;
  const count = plan(db, Date.now()).due.length;
  const label = count ? " · " + count : "";
  if ($("dueCount").textContent !== label) {
    $("dueCount").textContent = label;
    panel.outerHTML = dashboard();
    bindDashboard(selected());
  }
}, 10000);

const verseMarkup = (text) =>
  `<div class="poem">${text
    .split("\n")
    .map((v) => `<span>${esc(v) || "&#160;"}</span>`)
    .join("")}</div>`;
function showGuide(p) {
  const s = p.guide,
    t = s.queue[0],
    r = s.result;
  const summary = s.summary,
    ls = lines(p);
  const recalled = new Set();
  for (const e of s.history)
    if (e.autonomous) for (let i = e.a; i <= e.b; i++) recalled.add(i);
  const count = recalled.size;
  const clock = Math.floor(summary.elapsed / 1000);
  const main = $("main");
  const button = (id, label, primary = false) =>
    `<button id="${id}" class="btn ${primary ? "primary" : ""}">${label}</button>`;
  const leave = () => {
    tick();
    mode = "read";
    render();
    $("guide").focus();
  };
  if (s.finished) {
    main.innerHTML = `<h1>${s.validated && !s.queue.length ? "Poème récité de mémoire" : "Bilan de séance"}</h1>
 <p>${esc(p.title)} · ${Math.floor(clock / 60)} min ${clock % 60} s</p>
 <p>Nouveaux vers travaillés · ${summary.fresh.length}</p>
 <p>Passages restitués sans indice · ${summary.success.length}</p>
 <p>Vers rappelés à l’échéance · ${summary.reviews.length}</p>
 <p>Passages à retravailler · ${summary.missed.length}</p>
 ${summary.missed.map((id) => `<p class="context">${esc(ls[Number(id.split(":")[1].split("-")[0])])}…</p>`).join("")}
 <p>${count} / ${ls.length} vers déjà restitués sans indice · ${mastered(p)} consolidés à long terme</p>
 ${button("return", "Retour au poème", true)}`;
    $("return").onclick = leave;
    window.scrollTo(0, 0);
    return;
  }
  const { text, items, mask, answer } = prompt(p, s);
  const sorting = ["words", "order"].includes(t.type);
  const part = blocks(p).findIndex((b) => b.a <= t.a && b.b >= t.a) + 1;
  const heading =
    t.type === "first" && t.a === 0
      ? "Retrouve le tout premier vers"
      : titles[t.type];
  main.innerHTML = `<div class="practice">
 <div class="topline"><span class="small">${Math.floor(clock / 60)} / ${s.minutes} min · ${count}/${ls.length} vers rappelés</span>${button("pause", "Pause")}</div>
 <p class="eyebrow">${t.review ? "Révision" : t.type === "test" || t.placement ? "Évaluation" : t.type === "full" ? "Poème entier" : t.type === "chain" ? "Depuis le début" : "Strophe " + part}${t.tries ? " · Nouvel essai" : ""}</p>
 <h2 tabindex="-1">${heading}</h2>
 ${["pair", "chain", "stanza", "test", "initials"].includes(t.type) ? `<p class="small">${t.a === t.b ? "Vers " + (t.a + 1) : "Vers " + (t.a + 1) + " à " + (t.b + 1)}</p>` : ""}
 ${t.type === "next" ? verseMarkup(ls[t.a - 1]) : ""}
 ${t.type === "read" ? verseMarkup(text) : t.type === "gap" ? verseMarkup(mask) : t.type === "initials" ? verseMarkup(initialLetters(text)) : ""}
 ${s.hint ? `<p class="small">Indice ${s.hint} / 5</p>${verseMarkup(clue(answer, s.hint))}` : ""}
 <div id="exercise"></div></div>`;
  const area = $("exercise");
  function refresh() {
    tick();
    showGuide(p);
  }
  $("pause").onclick = leave;
  function proceed() {
    tick();
    advance(p);
    save();
    showGuide(p);
    renderSide();
  }
  function grade(oral) {
    assess(p, db.progress, oral, Date.now(), db.preferences?.retention);
    refresh();
  }
  if (t.type === "read") {
    area.innerHTML = button("continue", "Je suis prêt", true);
    $("continue").onclick = proceed;
  } else if (r) {
    area.innerHTML = `<p class="feedback ${r.ok ? "" : "bad"}">${r.success ? "Restitué sans indice." : r.ok ? (s.hint ? "Juste avec aide. On y reviendra." : "C’est juste.") : "À reprendre."}</p>
 ${!r.ok && !s.reveal ? `<p class="small">Ta réponse</p>${verseMarkup(sorting ? s.picked.map((i) => items[i]).join(t.type === "order" ? "\n" : " ") : s.draft)}` : ""}
 ${r.diff.map((d) => `<p>${esc(d.kind)} · ${esc(d.word)}</p>`).join("")}
 <p class="small">Texte original</p>${verseMarkup(text)}${button("continue", "Continuer", true)}`;
    $("continue").onclick = proceed;
  } else if (s.reveal) {
    area.innerHTML = `<p>Compare avec ta récitation.</p>${verseMarkup(text)}<div class="actions">${button("miss", "À reprendre")}${button("got", "J’ai tout retrouvé", true)}</div>`;
    $("miss").onclick = () => grade(false);
    $("got").onclick = () => grade(true);
  } else {
    const tile = (i) =>
      `<button class="btn" data-index="${i}">${esc(items[i])}</button>`;
    area.innerHTML = `${
      sorting
        ? `<div class="tiles selected">${s.picked.map(tile).join("") || "Sélectionne dans l’ordre"}</div><div class="tiles">${s.order
            .filter((i) => !s.picked.includes(i))
            .map(tile)
            .join("")}</div>`
        : `<label for="draft">Ta réponse</label><textarea class="field" rows="${Math.min(8, 2 + t.b - t.a)}" id="draft" autocomplete="off" spellcheck="false">${esc(s.draft)}</textarea>`
    }
 <div class="actions">${button("checkGuide", "Vérifier", true)}${s.hint < 5 ? button("clue", "Indice") : ""}
 ${sorting ? "" : button("oral", "J’ai récité · comparer")}</div>`;
    if (sorting) {
      for (const b of area.querySelectorAll("[data-index]"))
        b.onclick = () => {
          const i = +b.dataset.index;
          if (s.picked.includes(i)) s.picked.splice(s.picked.indexOf(i), 1);
          else s.picked.push(i);
          refresh();
          area
            .querySelector(`[data-index="${i}"]`)
            .focus({ preventScroll: true });
        };
    } else {
      $("draft").oninput = (e) => {
        s.draft = e.target.value;
        save();
      };
      $("oral").onclick = () => {
        s.reveal = true;
        refresh();
      };
    }
    $("checkGuide").onclick = () => grade();
    if ($("clue"))
      $("clue").onclick = () => {
        s.hint++;
        refresh();
      };
  }
  main.querySelector("h2").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function bindDashboard(p) {
  if ($("preferences")) {
    $("preferences").onsubmit = (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      if (!Number.isSafeInteger(+f.limit)) return;
      db.preferences = {
        minutes: +f.minutes,
        limit: +f.limit,
        mode: f.mode,
        retention: +f.retention,
      };
      save();
      render();
    };
    if ($("beginReviews")) $("beginReviews").onclick = () => review("all");
    $("thisPoem").onclick = () => review(p.id);
    $("hardOnly").onclick = () => review("hard");
  }
}
function dashboard() {
  const x = db.preferences ?? defaults;
  const { due, late, fresh, seconds, forecast, queue } = plan(db, Date.now());
  const active = db.poems.filter((p) => !p.archived);
  const maintained = active.filter(
    (p) =>
      p.guide?.validated ||
      p.controls?.some(
        (e) => e.range === "0-" + (lines(p).length - 1) && e.rating > 1,
      ),
  ).length;
  const learning =
    active.filter(
      (p) =>
        p.guide ||
        p.controls?.length ||
        lines(p).some((_, i) => info(p, i).attempts),
    ).length - maintained;
  const options = (values, value) =>
    values
      .map((v) => `<option ${v === value ? "selected" : ""}>${v}</option>`)
      .join("");
  return `<section class="memory">
    <div class="eyebrow">Ma mémoire · aujourd’hui</div>
    <h2>${due.length ? due.length + " à réviser aujourd’hui" : "Tout est à jour."}</h2>
    <p class="small">${late} en retard · ${due.filter((t) => t.rank === -1).length} en réapprentissage · ${due.filter((t) => t.rank === 0).length} en apprentissage court · ${due.filter((t) => t.range).length} récitations cumulatives</p>
    <p>${fresh.length} nouveaux vers disponibles · séance proposée ≈ ${Math.ceil(seconds / 60)} min</p>
    ${queue.length ? '<button class="btn primary" id="beginReviews">Commencer mes révisions</button>' : ""}
    <details><summary>Prévisions et réglages</summary>
    <p>${learning} poème(s) en cours d’apprentissage · ${maintained} en entretien de mémoire</p>
    <p>Échéances à venir sur 7 jours · ${forecast(7)}<br>Sur 30 jours · ${forecast(30)}</p>
    <p class="small">Ces prévisions évolueront avec tes réponses.</p>
    <form id="preferences">
    <label>Durée en minutes<select name="minutes">${options(rules.durations, x.minutes)}</select></label>
    <label>Nouveaux vers par jour au maximum<input type="number" required min="0" name="limit" value="${x.limit}"></label>
    <label>Mode préféré<select name="mode">${options(["oral", "mental", "écrit"], x.mode)}</select></label>
    <details><summary>Réglages avancés</summary>
    <label>Rétention visée en %<select name="retention">${options(
      Array.from({ length: 11 }, (_, i) => 85 + i),
      x.retention,
    )}</select></label>
    <p class="small">Un objectif plus élevé entraîne généralement plus de révisions. Il ne garantit pas la mémorisation.</p></details>
    <button class="btn">Enregistrer</button></form></details>
    <div class="actions"><button id="thisPoem">Réviser ce poème</button><button id="hardOnly">Passages difficiles échus</button></div>
  </section>`;
}
function memoryStats(p) {
  const all = lines(p).map((_, i) => info(p, i));
  const events = all
    .flatMap((x) =>
      (x.events ?? []).slice(1).map((e, i) => ({
        ...e,
        deferred: e.at - x.events[i].at >= 86400000,
      })),
    )
    .filter((e) => !e.context.hints);
  const pct = (n) => Math.round(100 * n) + " %";
  const observed = (group) =>
    group.length < 5
      ? "historique insuffisant (" + group.length + ")"
      : pct(group.filter((e) => e.rating > 1).length / group.length) +
        " (" +
        group.length +
        " essais)";
  const estimates = all
    .filter((x) => x.card)
    .map((x) => probability(x, Date.now()));
  return `<p>Parcouru · ${pct(all.filter((x) => x.attempts).length / all.length)}<br>
  Validé sans aide depuis la migration · ${pct(all.filter((x) => x.events?.some((e) => e.rating > 1)).length / all.length)}<br>
  Rappel estimé sur ${estimates.length} passages · ${estimates.length ? pct(estimates.reduce((a, b) => a + b) / estimates.length) : "—"}</p>
  <p class="small">Réussite observée à court terme · ${observed(events.filter((e) => !e.deferred))}<br>
  Différée · ${observed(events.filter((e) => e.deferred))}</p>`;
}

function render() {
  renderSide();
  if (session) {
    renderSession();
    if (session.support) {
      const exercise = document.createElement("details");
      exercise.className = "memory";
      exercise.innerHTML = `<summary>À consolider · reprends le passage précédent</summary>
      <p>Essaie avec les initiales, sans nouvelle note.</p>
      <div class="target">${esc(initialLetters(session.support))}</div>
      <details><summary>Relire</summary><div class="target">${esc(session.support)}</div></details>`;
      $("main").prepend(exercise);
    }
    if (session.undo) {
      const undo = document.createElement("button");
      undo.className = "btn quiet";
      undo.textContent = "Annuler la dernière évaluation";
      undo.id = "undo";
      undo.onclick = session.undo;
      $("main").prepend(undo);
    }
    return;
  }
  const p = selected();
  if (!p) {
    $("main").innerHTML = `<h1>Aucun poème actif</h1>
      <p>Retrouve tes textes dans « Poèmes archivés » ou choisis un nouveau poème dans <a href="#anthologie">l’anthologie</a>.</p>
      <button id="showArchives" class="btn">Voir les archives</button>`;
    $("showArchives").onclick = () => {
      $("shelf").classList.add("open");
      $("toggle").setAttribute("aria-expanded", "true");
      $("archives").open = true;
      $("archives").querySelector("summary").focus();
    };
    return;
  }
  if (mode === "guide") return showGuide(p);
  const ls = lines(p),
    m = mastered(p),
    seen = ls.filter((_, i) => info(p, i).attempts > 0).length,
    d = due().filter((c) => c.p.id === p.id).length;
  let content = "";
  if (mode === "read") {
    content = /* HTML */ `${dashboard()}${setupGuide(p)}
      <div class="actions">
        <button class="btn" id="learn">Vers par vers</button
        ><button class="btn" id="recite">Réciter</button>
        <button id="tabStats">Progression</button>
      </div>
      <div class="poem">
        ${isProse(p)
          ? proseHTML(p.text.split("\n\n").map((x) => x.split("\n")))
          : p.text
              .split(/\r?\n/)
              .map((line) => /* HTML */ `<span>${esc(line) || "&#160;"}</span>`)
              .join("")}
      </div>
      ${p.source
        ? /* HTML */ `<a
            class="small"
            href="${esc(p.source)}"
            target="_blank"
            rel="noopener"
            >Source du texte</a
          >`
        : ""}`;
  } else {
    content =
      memoryStats(p) +
      /* HTML */ `<p class="small">
        Un ${unit(p)} devient consolidé après avoir atteint trois niveaux de
        rappel. Ce statut ne garantit pas une mémorisation définitive.
      </p>` +
      ls
        .map((l, i) => {
          const a = info(p, i);
          return /* HTML */ `<div class="linecard">
            <span class="small">${i + 1}</span><span>${esc(l)}</span
            ><span class="small"
              >${a.attempts === 0
                ? "Nouveau"
                : a.level >= 3
                  ? "Consolidé"
                  : a.level === 0
                    ? "À reprendre"
                    : "Niveau " + a.level}${a.attempts
                ? " · Prochaine révision " +
                  new Date(a.due).toLocaleString("fr-FR")
                : ""}${a.errors ? " · " + a.errors + " erreur(s)" : ""}</span
            >
          </div>`;
        })
        .join("");
  }
  $("main").innerHTML = /* HTML */ `<div class="heading">
      <h1>${esc(p.title)}</h1>
      <p>${esc(p.author || "Auteur inconnu")}</p>
    </div>
    ${mode === "stats"
      ? `<div class="topline">
      <button id="tabRead">← Le poème</button><span class="small">${statusOf(p)}</span>
    </div>
    <div class="stats">
      <div class="stat">
        <b>${seen}/${ls.length}</b
        ><span class="small">${isProse(p) ? "Passages" : "Vers"} étudiés</span>
      </div>
      <div class="stat">
        <b>${Math.round((m / ls.length) * 100)} %</b
        ><span class="small">Consolidés</span>
      </div>
      <div class="stat"><b>${d}</b><span class="small">À réviser</span></div>
    </div>
    ${guideStats(p)}`
      : ""}
    ${content}`;
  bindDashboard(p);
  const switchView = $("tabStats") || $("tabRead");
  switchView.onclick = () => {
    mode = mode === "read" ? "stats" : "read";
    render();
    ($("tabStats") || $("tabRead")).focus({ preventScroll: true });
  };
  if ($("guide")) {
    const context = $("context");
    catalogue.then((data) => {
      const entry = data?.poems.find((x) => x.id === p.id);
      if (entry)
        context.textContent = [entry.book, entry.year, entry.intro]
          .filter(Boolean)
          .join(" · ");
    });
    $("guide").onclick = () => {
      closeLibrary();
      startGuide(
        p,
        $("placement")?.value || "new",
        +$("minutes").value,
        db.progress,
      );
      mode = "guide";
      lastTick = Date.now();
      save();
      render();
    };
  }
  if ($("learn"))
    $("learn").onclick = () =>
      start(
        ls
          .map((_, i) => ({ p, i }))
          .filter((c) => info(c.p, c.i).attempts === 0)
          .concat(
            ls
              .map((_, i) => ({ p, i }))
              .filter((c) => info(c.p, c.i).attempts > 0),
          )
          .slice(0, 6)
          .sort((a, b) => a.i - b.i),
        "learn",
      );
  if ($("recite"))
    $("recite").onclick = () =>
      start(
        ls.map((_, i) => ({ p, i })),
        "recite",
      );
}
function start(cards, type) {
  if (!$("catalog").hidden) {
    history.replaceState(null, "", "#repertoire");
    route();
  }
  closeLibrary();
  mode = "read";
  session = null;
  window.scrollTo(0, 0);
  if (!cards.length) {
    $("main").innerHTML =
      '<h1>Tout est à jour.</h1><p>Les passages déjà étudiés reviendront à leur échéance. En attendant, tu peux apprendre un nouveau poème.</p><button id="back" class="btn primary">Retour à la bibliothèque</button>';
    $("back").onclick = render;
    return;
  }
  session = {
    cards,
    type,
    index: 0,
    done: 0,
    success: 0,
  };
  resetCard();
  render();
}
function resetCard() {
  step = session.type === "learn" ? 0 : 1;
  hints = 0;
  checked = false;
  shown = false;
  correct = false;
}
function renderSession() {
  window.scrollTo(0, 0);
  if (session.index >= session.cards.length) {
    $("main").innerHTML = /* HTML */ `<h1>Séance terminée</h1>
      <div class="stats">
        <div class="stat">
          <b>${session.done}</b><span class="small">Tentatives évaluées</span>
        </div>
        <div class="stat">
          <b>${session.success}</b
          ><span class="small">Rappels corrects sans indice</span>
        </div>
      </div>
      <p>Les échéances ont été mises à jour selon tes réponses.</p>
      <button class="btn primary" id="finish">
        Retour à la bibliothèque
      </button>`;
    $("finish").onclick = () => {
      session = null;
      render();
    };
    return;
  }
  const { p, i, b, range } = session.cards[session.index],
    ls = lines(p),
    target = ls.slice(i, (b ?? i) + 1).join("\n"),
    prev = range
      ? i === 0 && b === ls.length - 1
        ? "Récite le poème intégralement"
        : "Récite les vers " + (i + 1) + " à " + (b + 1)
      : ls[i - 1];
  const name = {
    learn: "Apprentissage",
    recite: "Récitation",
    review: "Révision espacée",
  }[session.type];
  $("main").innerHTML = /* HTML */ `<div class="topline">
      <span class="eyebrow"
        >${name} · ${session.index + 1}/${session.cards.length}</span
      ><button class="btn quiet" id="exit">Quitter</button>
    </div>
    <div class="bar">
      <i style="width:${(100 * session.index) / session.cards.length}%"></i>
    </div>
    <h2>${esc(p.title)}</h2>
    <p class="small">
      ${esc(p.author)} · ${isProse(p) ? "Passage" : "Vers"}
      ${i + 1}/${ls.length}
    </p>
    ${prev
      ? /* HTML */ `<div class="context">${esc(prev)}</div>`
      : `<div class="context">Premier ${unit(p)} du poème</div>`}${step === 0
      ? /* HTML */ `<div class="target">${esc(target)}</div>
          <p>
            Lis ce ${unit(p)} à voix haute, puis essaie de le restituer de
            mémoire.
          </p>
          <button class="btn primary" id="hide">Masquer et réciter</button>`
      : /* HTML */ `<div id="cue" class="target">
            ${session.type === "recite"
              ? `Récite le ${unit(p)} suivant…`
              : range
                ? "Récite ce passage de mémoire…"
                : `À toi de retrouver le ${unit(p)}…`}
          </div>
          <div id="hint" class="hint"></div>
          <textarea
            class="answer"
            id="answer"
            aria-label="Ton ${unit(p)}"
            placeholder="Écris le ${unit(p)} de mémoire…"
            rows="3"
          ></textarea>
          <div id="feedback" class="feedback" role="status"></div>
          <div class="actions" id="checkActions">
            <button class="btn primary" id="compareOral">
              J’ai récité · comparer</button
            ><button class="btn" id="check">Vérifier</button
            ><button class="btn" id="hintBtn">Indice</button
            ><button class="btn quiet" id="show">Afficher la réponse</button>
          </div>
          <div id="rating"></div>
          <p class="small">
            Entrée pour vérifier · accents, majuscules et ponctuation non
            pénalisés.
          </p>`}`;
  if (session.type === "review") {
    const task = session.cards[session.index];
    const label = task.fresh
      ? "Nouveau"
      : task.range
        ? "Récitation cumulative"
        : task.rank <= 0
          ? "À consolider"
          : "Révision";
    $("main").querySelector(".eyebrow").textContent =
      label + " · " + (session.index + 1) + "/" + session.cards.length;
  }
  $("exit").onclick = () => {
    session = null;
    render();
  };
  if (step === 0) {
    $("hide").onclick = () => {
      step = 1;
      render();
    };
    return;
  }
  const answer = $("answer");
  const preference = (db.preferences ?? defaults).mode;
  session.responseMode = preference;
  if (preference === "écrit" || session.type !== "review") answer.focus();
  if (preference === "écrit") $("checkActions").prepend($("check"));
  if (preference === "mental")
    $("compareOral").textContent = "J’ai récité mentalement · comparer";
  answer.oninput = () => {
    $("compareOral").disabled = !!answer.value.trim();
  };
  $("compareOral").onclick = () => {
    if (answer.value.trim()) return $("check").click();
    session.responseMode = preference === "mental" ? "mental" : "oral";
    correct = true;
    finishCard(target);
  };
  $("hintBtn").onclick = () => {
    hints++;
    $("hint").textContent =
      hints === 1
        ? target.split(/\s+/).slice(0, 1).join(" ") + "…"
        : target
            .split(/\s+/)
            .map((w) => w.charAt(0) + "…")
            .join(" ");
    if (hints >= 2) $("hintBtn").disabled = true;
  };
  $("check").onclick = () => {
    if (!answer.value.trim()) {
      $("feedback").textContent = "Écris une réponse ou affiche la réponse.";
      return;
    }
    session.responseMode = "écrit";
    // Accepter aussi les élisions et mots composés saisis sans ponctuation.
    const joined = (s) => normalize(s.replace(/[’‘ʼ'‐‑-]/gu, ""));
    correct =
      normalize(answer.value) === normalize(target) ||
      joined(answer.value) === joined(target);
    finishCard(target);
  };
  $("show").onclick = () => {
    shown = true;
    finishCard(target);
  };
  answer.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!checked) $("check").click();
    }
  };
}
function finishCard(target) {
  checked = true;
  $("cue").textContent = target;
  $("answer").readOnly = true;
  $("checkActions").hidden = true;
  $("checkActions").style.display = "none";
  $("feedback").textContent =
    !shown && session.responseMode !== "écrit"
      ? "Compare avec ta récitation."
      : shown
        ? "Réponse affichée."
        : correct
          ? hints
            ? "Correct, avec indice."
            : "Exact !"
          : "Ta réponse n’est pas tout à fait exacte. Compare avec le texte.";
  $("feedback").className = "feedback" + (!correct ? " bad" : "");
  const task = session.cards[session.index];
  const old = info(task.p, task.i);
  const now = Date.now();
  const results = task.range
    ? null
    : preview(old, now, db.preferences?.retention);
  const names = ["À revoir", "Difficile", "Bien", "Facile"];
  $("rating").innerHTML =
    '<p class="small">Oubli ou aide · À revoir. Sans aide, choisis selon ton aisance.</p><div class="grade">' +
    names
      .map((name, i) => {
        const minutes = results
          ? Math.round((results[i + 1].card.due - now) / 60000)
          : 0;
        const delay =
          minutes >= 1440
            ? Math.round(minutes / 1440) + " j"
            : minutes + " min";
        return `<button class="btn" data-grade="${i}" ${i && (!correct || shown || hints) ? "disabled" : ""}>${name}<small>${results ? delay : ""}</small></button>`;
      })
      .join("") +
    "</div>";
  const attempt = crypto.randomUUID();
  document.querySelectorAll("[data-grade]").forEach(
    (b) =>
      (b.onclick = () => {
        if (!b.isConnected || !checked || b.disabled) return;
        rate(+b.dataset.grade + 1, attempt);
      }),
  );
}
function rate(rating, id) {
  const { p, i, range, control } = session.cards[session.index];
  const k = key(p, i),
    old = db.progress[k],
    at = Date.now();
  const context = {
    type: session.type,
    mode: session.responseMode,
    hints,
    incorrect: !correct || shown,
  };
  if (range) {
    const scheduleState = schedule(
      control ?? { level: 0, attempts: 0, errors: 0, due: 0 },
      rating - 1,
      rating === 1,
      at,
    );
    (p.controls ??= []).push({
      unit: p.id + ":" + range,
      range,
      id,
      at,
      context,
      rating,
      schedule: scheduleState,
    });
  } else {
    db.progress[k] = evaluate(
      old,
      k,
      rating,
      at,
      context,
      db.preferences?.retention,
      id,
    );
  }
  session.support = rating === 1 ? $("cue").textContent : null;
  session.undo = () => {
    session.support = null;
    if (range) {
      p.controls.pop();
      if (!p.controls.length) delete p.controls;
    } else if (old) db.progress[k] = old;
    else delete db.progress[k];
    session.index--;
    session.done--;
    if (rating > 1) session.success--;
    session.undo = null;
    save();
    resetCard();
    render();
  };
  session.done++;
  if (rating > 1) session.success++;
  session.index++;
  save();
  resetCard();
  render();
}
function review(scope) {
  const { queue } = plan(db, Date.now(), scope);
  start(queue, "review");
}
function bindControls() {
  $("daily").onclick = () => {
    const { due, queue } = plan(db, Date.now());
    start(due.length ? queue : [], "review");
  };
  $("closeDialog").onclick = () => $("addDialog").close();
  $("addForm").onsubmit = (e) => {
    e.preventDefault();
    const title = $("newTitle").value.trim(),
      text = $("newText").value.trim();
    if (!title || !text) return;
    const id = "custom-" + Date.now();
    db.poems.push({ id, title, author: $("newAuthor").value.trim(), text });
    db.selected = id;
    mode = "read";
    session = null;
    save();
    $("addDialog").close();
    $("addForm").reset();
    render();
  };
}
function closeLibrary() {
  $("toggle").setAttribute("aria-expanded", "false");
  $("shelf").classList.remove("open");
}
function bindBackup() {
  $("toggle").onclick = () =>
    $("toggle").setAttribute(
      "aria-expanded",
      String($("shelf").classList.toggle("open")),
    );
  $("backup").onclick = $("settings").onclick = () => {
    $("result").textContent = "";
    $("options").showModal();
  };
  $("export").onclick = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([encode(db)], { type: "application/json" }),
    );
    link.download = "verso-" + new Date().toISOString().slice(0, 10) + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  };
  $("import").onclick = () => $("file").click();
  $("file").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    let next;
    try {
      next = decode(await file.text());
    } catch {
      $("result").textContent =
        "Fichier illisible, invalide ou incompatible. Aucune modification.";
      return;
    }
    if (
      !confirm(
        "Remplacer toute ta bibliothèque et ta progression par cette sauvegarde de " +
          next.poems.length +
          " poème(s) et quitter la séance en cours ?",
      )
    )
      return;
    try {
      persist(next, true);
    } catch (err) {
      $("result").textContent = err.message;
      return;
    }
    db = next;
    session = null;
    mode = "read";
    $("storageNotice").textContent = "";
    $("result").textContent = "Bibliothèque et progression restaurées.";
    render();
    route();
  };
}
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      $("offline").textContent = "Disponible hors connexion";
    })
    .catch(() => {
      $("offline").textContent = "Mode hors connexion indisponible";
    });
}

function statusOf(p) {
  if (!p) return "Hors répertoire";
  if (p.archived) return "Archivé";
  const verses = lines(p);
  if (p.guide && !p.guide.validated) return "En cours d’apprentissage";
  if (mastered(p) === verses.length && p.guide?.validated) return "Maîtrisé";
  const seen = verses.filter((_, i) => info(p, i).attempts);
  return seen.length === 0
    ? "À apprendre"
    : seen.length === verses.length
      ? "En révision"
      : "En cours d’apprentissage";
}
const member = (p) => db.poems.find((x) => x.id === p.id);
const favorite = (p) => db.favorites?.includes(p.id);
const lengthLabel = (p) =>
  isProse(p)
    ? "Prose"
    : p.lines <= 12
      ? "Court (≤ 12 vers)"
      : p.lines <= 24
        ? "Moyen (13 à 24 vers)"
        : "Long (25 vers et plus)";
const facets = {
  author: ["Auteur", (p) => p.author],
  century: ["Siècle", (p) => p.century + "ᵉ siècle"],
  movement: ["Mouvement", (p) => p.movement],
  themes: ["Thème", (p) => p.themes],
  length: ["Longueur", lengthLabel],
  difficulty: ["Difficulté", (p) => p.difficulty],
};
let filters = {},
  collection = "",
  query = "",
  onlyFavorites = false;
function description(p) {
  return esc(
    (isProse(p)
      ? "Poème en prose · " + p.stanzas.length + " paragraphes"
      : p.lines + " vers") +
      " · " +
      p.difficulty +
      " · " +
      statusOf(member(p)),
  );
}
function results({ poems, collections, authors }) {
  const words = normalize(query).split(" ");
  const list = poems.filter((p) => {
    if (onlyFavorites && !favorite(p)) return false;
    if (collection && !collections[collection].includes(p.id)) return false;
    if (
      !Object.entries(filters).every(
        ([k, v]) => !v || [facets[k][1](p)].flat().includes(v),
      )
    )
      return false;
    const index = normalize(
      [
        p.author,
        p.title,
        ...(p.aliases || []),
        p.book,
        ...p.themes,
        ...p.stanzas.flat(),
      ].join(" "),
    );
    return words.every((w) => index.includes(w));
  });
  $("authorMatches").innerHTML = "";
  if (
    normalize(query) &&
    !onlyFavorites &&
    !collection &&
    !Object.values(filters).some(Boolean)
  ) {
    $("authorMatches").innerHTML = authors
      .filter((a) => {
        const index = normalize([a.name, ...a.references].join(" "));
        return words.every((w) => index.includes(w));
      })
      .map(
        (a) =>
          `<a class="directoryLink" href="#auteur/${esc(a.id)}">Fiche · ${esc(a.name)} →</a>`,
      )
      .join("");
  }
  $("count").textContent = list.length
    ? list.length + " poème" + (list.length > 1 ? "s" : "")
    : "Aucun poème. Essaie d’élargir ta recherche.";
  if (collection === classics) {
    const order = collections[classics];
    list.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }
  $("cards").innerHTML = list
    .map(
      (p) =>
        `<a href="#poeme/${esc(p.id)}"><span class="by">${esc(p.author)}${favorite(p) ? " · ♥" : ""}</span><h2>${esc(p.title)}</h2><p>${isProse(p) ? esc(p.stanzas[0].slice(0, 2).join(" ")) : p.stanzas.flat().slice(0, 2).map(esc).join("<br>")}</p><small>${description(p)}</small></a>`,
    )
    .join("");
}
let authorSearch = "";
function authorDates(a) {
  return (
    (a.approxBirth ? "vers " : "") +
    a.birth +
    "–" +
    (a.approxDeath ? "vers " : "") +
    (a.death ?? "après " + a.deathAfter)
  );
}

function directory({ authors, poems }) {
  $("catalog").innerHTML =
    `<a class="directoryLink" href="#anthologie">← L’anthologie</a>
    <div class="opening"><h1>${authors.length} voix de la poésie</h1></div>
    <label>Rechercher un auteur, un mouvement ou une œuvre
      <input id="authorSearch" class="field" type="search" value="${esc(authorSearch)}" placeholder="Éluard, négritude, Liberté…">
    </label><p class="small" role="status" id="authorCount"></p>
    <div id="authorList"></div>`;
  function show() {
    const words = normalize(authorSearch).split(" ");
    const matches = authors.filter((a) => {
      const titles = poems
        .filter((p) => p.author === a.name)
        .map((p) => p.title);
      const index = normalize(
        [a.name, a.movement, ...a.references, ...titles].join(" "),
      );
      return words.every((w) => index.includes(w));
    });
    $("authorCount").textContent = matches.length
      ? matches.length +
        (matches.length === 1 ? " fiche" : " fiches") +
        " · Par année de naissance"
      : "Aucune fiche trouvée.";
    $("authorList").innerHTML = matches
      .sort((a, b) => a.birth - b.birth)
      .map(
        (a) =>
          `<a href="#auteur/${esc(a.id)}"><span class="by">${esc(authorDates(a))}</span>
      <h2>${esc(a.name)}</h2><span>${esc(a.movement)}</span>
      <small>${a.selection.length ? a.selection.length + (a.selection.length === 1 ? " texte à lire" : " textes à lire") : "Repères bibliographiques"}</small></a>`,
      )
      .join("");
  }
  $("authorSearch").oninput = (e) => {
    authorSearch = e.target.value;
    show();
  };
  show();
}

function authorPage(a, poems) {
  const available = poems.filter((p) => p.author === a.name);
  const selected = a.selection.map((id) => available.find((p) => p.id === id));
  $("catalog").innerHTML = `<article>
    <a href="#auteurs">← Toutes les fiches</a>
    <div class="heading"><h1>${esc(a.name)}</h1>
      <p>${esc(authorDates(a))} · ${esc(a.movement)}</p></div>
    <p class="lead">${esc(a.bio)}</p>
    ${
      selected.length
        ? `<h2>À lire dans Verso</h2>
      ${selected.map((p) => `<a class="authorWork" href="#poeme/${esc(p.id)}"><strong>${esc(p.title)}</strong><small>${description(p)}</small></a>`).join("")}`
        : ""
    }
    ${available.length > selected.length ? `<button class="btn" id="moreFromAuthor">Voir les ${available.length} textes</button>` : ""}
    ${
      a.references.length
        ? `<h2>En bibliothèque</h2><p class="small">${esc(a.note || "Ces références ne sont pas proposées à l’apprentissage.")}</p>
      <ul>${a.references.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <a target="_blank" rel="noopener" href="https://catalogue.bnf.fr/rechercher.do?motRecherche=${encodeURIComponent(a.name)}&amp;critereRecherche=0&amp;depart=0">Rechercher dans le catalogue de la BnF ↗</a>`
        : ""
    }
    </article>`;
  if ($("moreFromAuthor")) $("moreFromAuthor").onclick = () => byAuthor(a.name);
}

function byAuthor(name) {
  filters = { author: name };
  query = collection = "";
  onlyFavorites = false;
  location.hash = "anthologie";
}

const classics = "Les grands classiques de la poésie française";

function browse(data) {
  const { poems, collections } = data;
  const select = (k) => {
    const [label, get] = facets[k];
    return `<label>${label}<select class="field" id="${k}"><option value="">Tous les choix</option>${[
      ...new Set(poems.flatMap(get)),
    ]
      .sort((a, b) => a.localeCompare(b, "fr"))
      .map(
        (v) =>
          `<option ${filters[k] === v ? "selected" : ""}>${esc(v)}</option>`,
      )
      .join("")}</select></label>`;
  };
  $("catalog").innerHTML =
    `<div class="opening"><h1>L’anthologie</h1><a class="directoryLink" href="#auteurs">Explorer les ${data.authors.length} fiches d’auteurs →</a></div>
 <label id="collectionPicker">Collection<select class="field" id="collectionChoice">${["", ...Object.keys(collections)].map((c) => `<option value="${esc(c)}" ${collection === c ? "selected" : ""}>${esc(c || "Tout parcourir")}</option>`).join("")}</select></label>
 <div id="collections">${["", ...Object.keys(collections)].map((c) => `<button data-name="${esc(c)}" aria-pressed="${collection === c}">${esc(c || "Tout parcourir")}</button>`).join("")}</div>
 <div class="search"><label>Rechercher<input class="field" id="query" type="search" placeholder="Titre, auteur, vers…" value="${esc(query)}"></label>${select("author")}
 <button class="btn" aria-pressed="${onlyFavorites}" id="favorites">♡ Mes favoris</button></div>
 <details ${Object.keys(filters).some((k) => k !== "author" && filters[k]) ? "open" : ""}><summary>Plus de filtres</summary><div class="search">${Object.keys(facets).slice(1).map(select).join("")}</div></details>
 <div class="actions"><strong id="count" role="status"></strong><button id="clear">Tout effacer</button></div><div id="authorMatches"></div><div id="cards"></div>`;
  $("collections").onclick = (e) => {
    if (e.target.matches("button")) chooseCollection(e.target.dataset.name);
  };
  $("collectionChoice").onchange = (e) => chooseCollection(e.target.value);
  function chooseCollection(name) {
    history.replaceState(
      null,
      "",
      name === classics ? "#grands-classiques" : "#anthologie",
    );
    collection = name;
    $("collectionChoice").value = name;
    for (const b of $("collections").children)
      b.setAttribute("aria-pressed", b.dataset.name === name);
    results(data);
  }
  $("query").oninput = (e) => {
    query = e.target.value;
    results(data);
  };
  for (const k in facets)
    $(k).onchange = (e) => {
      filters[k] = e.target.value;
      results(data);
    };
  $("favorites").onclick = (e) => {
    onlyFavorites = !onlyFavorites;
    e.currentTarget.setAttribute("aria-pressed", onlyFavorites);
    results(data);
  };
  $("clear").onclick = () => {
    filters = {};
    history.replaceState(null, "", "#anthologie");
    collection = query = "";
    onlyFavorites = false;
    browse(data);
    $("query").focus();
  };
  results(data);
}
function poemPage(p, authors) {
  const profile = authors.find((a) => a.name === p.author);
  const copy = member(p);
  const text = p.stanzas.map((s) => s.join("\n")).join("\n\n");
  const started =
    copy && (copy.guide || lines(copy).some((_, i) => info(copy, i).attempts));
  $("catalog").innerHTML = `<article><a href="#anthologie">← L’anthologie</a>
 <div class="heading"><h1>${esc(p.title)}</h1><p>${esc(p.book)}${p.year ? " · " + p.year : ""}</p>
 <button class="by" id="writer">${esc(p.author)} (${esc(authorDates(p))})</button>
 ${profile ? `<a class="directoryLink" href="#auteur/${esc(profile.id)}">Fiche de l’auteur →</a>` : ""}</div>
 <p class="lead">${esc(p.intro)}</p><p class="small">${description(p)} · ${p.words} mots${isProse(p) ? " · " + p.lines + " passages à apprendre" : ""}<br>${esc([p.movement, ...p.themes].join(" · "))}</p>
 ${!copy ? placementPicker(p, "catalogPlacement") : ""}
 <div class="actions"><button id="begin" class="btn primary">${copy?.archived ? "Restaurer et apprendre" : started ? "Reprendre l’apprentissage" : "Commencer l’apprentissage"}</button>
 ${copy ? '<button class="btn" id="openCopy">' + (copy.archived ? "Restaurer dans mon répertoire" : "Voir dans mon répertoire") + "</button>" : '<button class="btn" id="enroll">Ajouter à mon répertoire</button>'}
 <button id="heart" class="btn" aria-pressed="${!!favorite(p)}">${favorite(p) ? "Retirer des favoris" : "Ajouter aux favoris"}</button></div>
 ${copy && copy.text !== text ? "<p>Ton répertoire conserve une autre version. Tu apprendras cette copie personnelle.</p>" : ""}
 <div class="poem">${isProse(p) ? proseHTML(p.stanzas) : p.stanzas.map((s, i) => `${p.speakers ? `<div class="eyebrow">${esc(p.speakers[i])}</div>` : ""}${p.envoi && i === p.stanzas.length - 1 ? '<div class="eyebrow">Envoi</div>' : ""}<p>${s.map((v) => `<span>${esc(v)}</span>`).join("")}</p>`).join("")}</div>
 <a href="${esc(p.source)}" target="_blank" rel="noopener">Source · ${esc(p.edition)}</a><p class="small">${esc(p.rights)}</p></article>`;
  function enroll() {
    if (!member(p)) {
      const { id, title, author, source } = p;
      db.poems.push({
        id,
        title,
        author,
        source,
        text,
        form: p.form,
        declared: $("catalogPlacement").value,
      });
      save();
      renderSide();
    }
  }
  function openCopy(learn) {
    enroll();
    if (copy) delete copy.archived;
    db.selected = p.id;
    session = null;
    mode = "read";
    closeLibrary();
    save();
    history.pushState(null, "", "#repertoire");
    route();
    closeLibrary();
    render();
    if (learn) ($("placement") || $("guide")).focus();
  }
  $("writer").onclick = () => byAuthor(p.author);
  $("begin").onclick = () => openCopy(true);
  if (copy) $("openCopy").onclick = () => openCopy(false);
  else
    $("enroll").onclick = () => {
      enroll();
      poemPage(p, authors);
      $("openCopy").focus();
    };
  $("heart").onclick = () => {
    db.favorites = favorite(p)
      ? db.favorites.filter((id) => id !== p.id)
      : [...(db.favorites || []), p.id];
    save();
    poemPage(p, authors);
    $("heart").focus();
  };
}
async function route() {
  if (mode === "guide" && $("pause")) {
    tick();
    mode = "read";
    render();
  }
  const hash = location.hash;
  const active =
    hash === "#auteurs" ||
    hash.startsWith("#auteur/") ||
    hash === "#grands-classiques" ||
    hash === "#anthologie" ||
    hash.startsWith("#poeme/");
  $("personal").hidden = active;
  $("catalog").hidden = !active;
  for (const a of $("spaces").children)
    a.setAttribute(
      "aria-current",
      (a.hash === "#anthologie") === active ? "page" : "false",
    );
  window.scrollTo(0, 0);
  if (!active) {
    if (
      hash === "#repertoire" &&
      matchMedia("(max-width:759px)").matches &&
      !session
    ) {
      $("shelf").classList.add("open");
      $("toggle").setAttribute("aria-expanded", "true");
    }
    return;
  }
  const data = await catalogue;
  if (hash !== location.hash) return;
  if (!data) {
    $("catalog").textContent =
      "Catalogue indisponible. Recharge la page en ligne.";
    return;
  }
  if (hash === "#grands-classiques") {
    filters = {};
    query = "";
    onlyFavorites = false;
    collection = classics;
  }
  const p = data.poems.find((x) => hash === "#poeme/" + x.id);
  const author = data.authors.find((a) => hash === "#auteur/" + a.id);
  if (author) authorPage(author, data.poems);
  else if (hash === "#auteurs") directory(data);
  else if (p) poemPage(p, data.authors);
  else browse(data);
  const title = $("catalog").querySelector("h1");
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
}
if (db) initialize();
