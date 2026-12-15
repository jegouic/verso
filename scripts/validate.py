"""Contrôle structurel hors ligne. --update recalcule les mesures."""
import argparse
import datetime
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parents[1] / "data"


def check(ok, context):
    if not ok:
        raise ValueError(f"Catalogue invalide — {context}")


def string(v):
    return isinstance(v, str) and v.strip()


def array(v):
    return isinstance(v, list) and v and all(string(x) for x in v)


def read(name):
    return json.loads((root / (name + ".json")).read_text(encoding="utf8"))


def validate(poems, collections, update=False):
    check(isinstance(poems, list) and poems, "poèmes")
    ids, titles, texts = set(), set(), set()
    initial = {p["id"]: p for p in read("initial")}
    for i, p in enumerate(poems):
        check(isinstance(p, dict), i)
        for k in "id title author book movement intro source edition rights".split():
            check(string(p.get(k)), f"{i} / {k}")
        key = p["id"]
        check(p.get("form", "verse") in ("verse", "prose"), key)
        check("aliases" not in p or array(p["aliases"]), key)
        check(re.fullmatch(r"[a-z0-9-]+", key) and not key.startswith("custom-")
              and key not in ids, f"identifiant {key}")
        ids.add(key)
        url = urlsplit(p["source"])
        check(url.scheme in ("https", "http") and url.hostname, key)
        check(array(p.get("themes")), key)
        check(all(type(p.get(k)) is int for k in ("birth", "century")), key)
        death = p.get("death")
        if "death" in p and death is None:
            check(type(p.get("deathAfter")) is int and p["birth"] < p["deathAfter"] < p["birth"] + 125, key)
            death = p["birth"] + 125
        check(type(death) is int and p["birth"] < death < datetime.date.today().year - 70
              and 1 <= p["century"] <= 21, key)
        check("year" in p and (p["year"] is None or
              type(p["year"]) is int and p["birth"] <= p["year"] <= datetime.date.today().year), key)
        check(isinstance(p.get("stanzas"), list) and p["stanzas"] and all(map(array,p["stanzas"])), key)
        if "speakers" in p:
            check(array(p["speakers"]) and len(p["speakers"]) == len(p["stanzas"]), key)
        lines = [v for stanza in p["stanzas"] for v in stanza]
        check(all(len(v.splitlines()) == 1 and "\n" not in v and "\r" not in v for v in lines), key)
        if key in initial:
            original = initial[key]
            check(all(p[k] == original[k] for k in ("title", "author", "source"))
                  and "\n\n".join("\n".join(s) for s in p["stanzas"]) == original["text"],
                  f"modification du texte historique {key}")
        title = (p["author"].strip().casefold(), p["title"].strip().casefold())
        text = re.sub(r"[\W_]", "", " ".join(lines).casefold())
        check(text and text not in texts and title not in titles, f"doublon {key}")
        texts.add(text)
        titles.add(title)
        n = len(lines)
        w = len(re.findall(r"[^\W_]+(?:[’'-][^\W_]+)*", " ".join(lines)))
        difficulty = ("Facile" if n <= 12 or w <= 75 else
                      "Exigeant" if n >= 28 or w >= 210 else "Intermédiaire")
        for field, value in dict(lines=n, words=w, difficulty=difficulty).items():
            if update:
                p[field] = value
            check(p.get(field) == value, f"{key} / {field}")
    check(initial.keys() <= ids, "texte historique absent")
    check(isinstance(collections, dict) and collections, "collections")
    for title, refs in collections.items():
        check(string(title) and array(refs) and len(set(refs)) == len(refs)
              and set(refs) <= ids, title)


def validate_authors(authors, poems):
    check(isinstance(authors, list) and authors, "fiches d’auteurs")
    ids, names = set(), set()
    index = {p["id"]: p for p in poems}
    for a in authors:
        check(isinstance(a, dict) and all(string(a.get(k)) for k in
              ("id", "name", "movement", "bio")), "fiche incomplète")
        name, key = a["name"], a["id"]
        check(re.fullmatch(r"[a-z0-9-]+", key) and key not in ids and name not in names, name)
        ids.add(key)
        names.add(name)
        check(type(a.get("birth")) is int and type(a.get("death")) is int
              and a["birth"] < a["death"], name)
        for field in ("selection", "references"):
            items = a.get(field)
            check(items == [] or array(items) and len(items) == len(set(items)), name)
        check(a["selection"] or a["references"], name)
        for ref in a["selection"]:
            check(ref in index and index[ref]["author"] == name, f"{name} / {ref}")
            check(all(a[k] == index[ref][k] for k in ("birth", "death", "movement")), name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--update", action="store_true")
    args = parser.parse_args()
    poems, collections = read("poems"), read("collections")
    validate(poems, collections, args.update)
    authors = read("authors")
    validate_authors(authors, poems)
    if args.update:
        (root / "poems.json").write_text(json.dumps(poems, ensure_ascii=False, indent=2)+"\n", encoding="utf8")
    print(len(poems), "poèmes,", len(collections), "collections,", len(authors), "fiches")
