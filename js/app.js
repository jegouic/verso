import { initial, catalogue } from "./poems.js";
import { schedule } from "./scheduler.js";
import { load, persist, decode, encode, lines } from "./storage.js";
let db = load(initial && { poems: initial, progress: {}, selected: "hugo" });
if (!db) {
  document.querySelector("#personal").innerHTML =
    '<p role="alert">Poèmes indisponibles. Vérifie ta connexion puis <a href="./">réessaie</a>.</p>';
  for (const id of ["daily", "settings", "backup"]) document.getElementById(id).disabled = true;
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
function selected() {
  return db.poems.find((p) => !p.archived && p.id === db.selected) ||
    db.poems.find((p) => !p.archived);
}
function due() {
  return db.poems.filter((p) => !p.archived).flatMap((p) =>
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
  const count = due().length;
  $("dueCount").textContent = count ? " · " + count : "";
  const archived = db.poems.filter((p) => p.archived);
  const active = selected();
  $("library").innerHTML =
    '<div class="eyebrow">Mes poèmes</div>' +
    db.poems.filter((p) => !p.archived)
      .map((p) => {
        const n = lines(p).length,
          seen = lines(p).filter((_, i) => info(p, i).attempts > 0).length;
        return /* HTML */ `<div class="shelf-row"><button
          class="sideitem ${p === active ? "active" : ""}"
          data-poem="${esc(p.id)}"
        >
          <strong>${esc(p.title)}</strong
          ><span class="small">${esc(p.author || "Auteur inconnu")}</span>
          ${seen ? `<span class="reading">${seen}/${n} vers étudiés</span>` : ""}
        </button>
        <button class="archive-action" data-archive="${esc(p.id)}"
          aria-label="Archiver ${esc(p.title)}">Archiver</button></div>`;
      })
      .join("") +
    (archived.length ? `<details id="archives" ${active ? "" : "open"}>
      <summary>Poèmes archivés (${archived.length})</summary>
      ${archived.map((p) => `<div class="shelf-row">
        <div><strong>${esc(p.title)}</strong><br><span class="small">${esc(p.author)}</span></div>
        <button class="archive-action" data-restore="${esc(p.id)}"
          aria-label="Restaurer ${esc(p.title)}">Restaurer</button></div>`).join("")}
    </details>` : "");
  for (const button of $("library").querySelectorAll("[data-archive], [data-restore]")) {
    button.onclick = () => {
      const { archive, restore } = button.dataset;
      const poem = db.poems.find((p) => p.id === (archive || restore));
      if (archive) {
        if (!confirm(`Archiver « ${poem.title} » ? Le poème quittera le répertoire actif et les révisions. Ta progression sera conservée.${session ? " La séance en cours sera interrompue." : ""}`)) return;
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
function render() {
  renderSide();
  if (session) {
    renderSession();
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
  const ls = lines(p),
    m = mastered(p),
    seen = ls.filter((_, i) => info(p, i).attempts > 0).length,
    d = due().filter((c) => c.p.id === p.id).length;
  let content = "";
  if (mode === "read") {
    content = /* HTML */ `<div class="actions">
        <button class="btn primary" id="learn">Apprendre</button
        ><button class="btn" id="recite">Réciter</button>
        <button id="tabStats">Progression</button>
      </div>
      <div class="poem">
        ${p.text
          .split(/\r?\n/)
          .map((line) => /* HTML */ `<span>${esc(line) || "&#160;"}</span>`)
          .join("")}
      </div>
      ${
        p.source
          ? /* HTML */ `<a
              class="small"
              href="${esc(p.source)}"
              target="_blank"
              rel="noopener"
              >Source du texte</a
            >`
          : ""
      }`;
  } else {
    content =
      /* HTML */ `<p class="small">Un vers devient consolidé après avoir atteint trois niveaux de rappel. Ce statut ne garantit pas une mémorisation définitive.</p>` +
      ls
        .map((l, i) => {
          const a = info(p, i);
          return /* HTML */ `<div class="linecard">
            <span class="small">${i + 1}</span><span>${esc(l)}</span
            ><span class="small"
              >${
                a.attempts === 0
                  ? "Nouveau"
                  : a.level >= 3
                    ? "Consolidé"
                    : a.level === 0
                      ? "À reprendre"
                      : "Niveau " + a.level
              }${a.errors ? " · " + a.errors + " erreur(s)" : ""}</span
            >
          </div>`;
        })
        .join("");
  }
  $("main").innerHTML = /* HTML */ `<div class="heading">
      <h1>${esc(p.title)}</h1>
      <p>${esc(p.author || "Auteur inconnu")}</p>
    </div>
    ${mode === "stats" ? `<div class="topline">
      <button id="tabRead">← Le poème</button><span class="small">${statusOf(p)}</span>
    </div>
    <div class="stats">
      <div class="stat">
        <b>${seen}/${ls.length}</b
        ><span class="small">Vers étudiés</span>
      </div>
      <div class="stat">
        <b>${Math.round((m / ls.length) * 100)} %</b
        ><span class="small">Consolidés</span>
      </div>
      <div class="stat"><b>${d}</b><span class="small">À réviser</span></div>
    </div>
    ` : ""}
    ${content}`;
  const switchView = $("tabStats") || $("tabRead");
  switchView.onclick = () => {
    mode = mode === "read" ? "stats" : "read";
    render();
    ($("tabStats") || $("tabRead")).focus({ preventScroll: true });
  };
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
  session = null;
  window.scrollTo(0, 0);
  if (!cards.length) {
    $("main").innerHTML =
      '<h1>Tout est à jour.</h1><p>Les vers déjà étudiés reviendront à leur échéance. En attendant, tu peux apprendre un nouveau poème.</p><button id="back" class="btn primary">Retour à la bibliothèque</button>';
    $("back").onclick = render;
    return;
  }
  session = {
    cards,
    type,
    index: 0,
    done: 0,
    success: 0,
    seenAgain: new Set(),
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
  const { p, i } = session.cards[session.index],
    ls = lines(p),
    target = ls[i],
    prev = ls.slice(Math.max(0, i - 2), i).join("\n");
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
    <p class="small">${esc(p.author)} · Vers ${i + 1}/${ls.length}</p>
    ${
      prev
        ? /* HTML */ `<div class="context">${esc(prev)}</div>`
        : '<div class="context">Premier vers du poème</div>'
    }${
      step === 0
        ? /* HTML */ `<div class="target">${esc(target)}</div>
            <p>
              Lis ce vers à voix haute, puis essaie de le restituer de mémoire.
            </p>
            <button class="btn primary" id="hide">Masquer et réciter</button>`
        : /* HTML */ `<div id="cue" class="target">
              ${
                session.type === "recite"
                  ? "Récite le vers suivant…"
                  : "À toi de retrouver le vers…"
              }
            </div>
            <div id="hint" class="hint"></div>
            <textarea
              class="answer"
              id="answer"
              aria-label="Ton vers"
              placeholder="Écris le vers de mémoire…"
              rows="3"
            ></textarea>
            <div id="feedback" class="feedback" role="status"></div>
            <div class="actions" id="checkActions">
              <button class="btn primary" id="check">Vérifier</button
              ><button class="btn" id="hintBtn">Indice</button
              ><button class="btn quiet" id="show">Afficher la réponse</button>
            </div>
            <div id="rating"></div>
            <p class="small">
              Entrée pour vérifier · accents, majuscules et ponctuation non
              pénalisés.
            </p>`
    }`;
  $("exit").onclick = () => {
    session = null;
    render();
  };
  if (step === 0) {
    $("hide").onclick = () => {
      step = 1;
      renderSession();
    };
    return;
  }
  const answer = $("answer");
  answer.focus();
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
      $("feedback").textContent = "Écris une réponse ou affiche le vers.";
      return;
    }
    // Accepter aussi les élisions et mots composés saisis sans ponctuation.
    const joined = (s) => normalize(s.replace(/[’‘ʼ'‐‑-]/gu, ""));
    correct = normalize(answer.value) === normalize(target) ||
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
  $("feedback").textContent = shown
    ? "Réponse affichée."
    : correct
      ? hints
        ? "Correct, avec indice."
        : "Exact !"
      : "Le vers n’est pas tout à fait exact. Compare avec le texte.";
  $("feedback").className = "feedback" + (!correct ? " bad" : "");
  const grades = [
    ["À revoir", "10 min"],
    ["Difficile", "1 jour"],
    ["Bien", "progressif"],
    ["Facile", "plus espacé"],
  ];
  $("rating").innerHTML =
    '<p class="small">Comment as-tu retrouvé ce vers ?</p><div class="grade">' +
    grades
      .map(
        (g, i) =>
          /* HTML */ `<button
            class="btn ${i === 2 ? "primary" : ""}"
            data-grade="${i}"
            ${
              ((!correct || shown) && i > 1) || (hints && i === 3)
                ? "disabled"
                : ""
            }
          >
            ${g[0]}<small ${i === 2 ? 'style="color:#e1eadf"' : ""}
              >${g[1]}</small
            >
          </button>`,
      )
      .join("") +
    "</div>";
  document
    .querySelectorAll("[data-grade]")
    .forEach((b) => (b.onclick = () => rate(+b.dataset.grade)));
}
function rate(g) {
  const { p, i } = session.cards[session.index],
    k = key(p, i),
    old = info(p, i);
  db.progress[k] = schedule(old, g, !correct || shown);
  session.done++;
  if (correct && !hints && !shown) session.success++;
  if (g === 0 && !session.seenAgain.has(k)) {
    session.seenAgain.add(k);
    session.cards.push({ p, i });
  }
  session.index++;
  save();
  resetCard();
  render();
}
function bindControls() {
  $("daily").onclick = () =>
    start(
      due().sort((a, b) => info(a.p, a.i).due - info(b.p, b.i).due),
      "review",
    );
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
  if (mastered(p) === verses.length) return "Maîtrisé";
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
  p.lines <= 12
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
  return esc(p.lines + " vers · " + p.difficulty + " · " + statusOf(member(p)));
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
      [p.author, p.title, p.book, ...p.themes, ...p.stanzas.flat()].join(" "),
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
  $("cards").innerHTML = list
    .map(
      (p) =>
        `<a href="#poeme/${esc(p.id)}"><span class="by">${esc(p.author)}${favorite(p) ? " · ♥" : ""}</span><h2>${esc(p.title)}</h2><p>${p.stanzas.flat().slice(0, 2).map(esc).join("<br>")}</p><small>${description(p)}</small></a>`,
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
  const started = copy && lines(copy).some((_, i) => info(copy, i).attempts);
  $("catalog").innerHTML = `<article><a href="#anthologie">← L’anthologie</a>
 <div class="heading"><h1>${esc(p.title)}</h1><p>${esc(p.book)}${p.year ? " · " + p.year : ""}</p>
 <button class="by" id="writer">${esc(p.author)} (${esc(authorDates(p))})</button>
 ${profile ? `<a class="directoryLink" href="#auteur/${esc(profile.id)}">Fiche de l’auteur →</a>` : ""}</div>
 <p class="lead">${esc(p.intro)}</p><p class="small">${description(p)} · ${p.words} mots<br>${esc([p.movement, ...p.themes].join(" · "))}</p>
 <div class="actions"><button id="begin" class="btn primary">${copy?.archived ? "Restaurer et apprendre" : started ? "Reprendre l’apprentissage" : "Commencer l’apprentissage"}</button>
 ${copy ? '<button class="btn" id="openCopy">' + (copy.archived ? "Restaurer dans mon répertoire" : "Voir dans mon répertoire") + '</button>' : '<button class="btn" id="enroll">Ajouter à mon répertoire</button>'}
 <button id="heart" class="btn" aria-pressed="${!!favorite(p)}">${favorite(p) ? "Retirer des favoris" : "Ajouter aux favoris"}</button></div>
 ${copy && copy.text !== text ? "<p>Ton répertoire conserve une autre version. Tu apprendras cette copie personnelle.</p>" : ""}
 <div class="poem">${p.stanzas.map((s, i) => `${p.envoi && i === p.stanzas.length - 1 ? '<div class="eyebrow">Envoi</div>' : ""}<p>${s.map((v) => `<span>${esc(v)}</span>`).join("")}</p>`).join("")}</div>
 <a href="${esc(p.source)}" target="_blank" rel="noopener">Source · ${esc(p.edition)}</a><p class="small">${esc(p.rights)}</p></article>`;
  function enroll() {
    if (!member(p)) {
      const { id, title, author, source } = p;
      db.poems.push({ id, title, author, source, text });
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
    if (learn) $("learn").click();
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
  const hash = location.hash;
  const active =
    hash === "#auteurs" ||
    hash.startsWith("#auteur/") ||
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
