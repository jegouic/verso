"""Comparer les textes à leurs transcriptions téléchargées séparément."""
import csv
from functools import lru_cache
import json
import re
import sys
import xml.etree.ElementTree as ET
import textwrap
from pathlib import Path
from validate import check, read

def manuscript(path):
    # Le premier texte du groupe est le manuscrit du Pont Mirabeau.
    group = ET.parse(path).find(".//{*}group/{*}text/{*}body")
    for parent in group.iter():
        for child in list(parent):
            if child.tag.endswith("}del"):
                child.text = ""
    return [[" ".join("".join(line.itertext()).split()) for line in stanza.findall("{*}l")]
            for stanza in group.findall(".//{*}lg")]


@lru_cache(maxsize=2)
def archive(path):
    with path.open(encoding="utf8") as file:
        return list(csv.reader(file))


def extract(p, folder, corpus):
    if "csvRow" in p:
        row = archive(folder / p["source"].split("/")[-1])[p["csvRow"]]
        check(row[0] == p["author"], p["id"])
        blocks = re.split(r"\n\s*\n", row[-1].strip())
        if blocks[0] in ("xxFable XVI, Livre V.", "Sonnet.", "Romance."):
            blocks.pop(0)
        if blocks[-1] == "Paris, mai 1842.":
            blocks.pop()
        if "speakers" in p:
            check(blocks[::2] == p["speakers"], p["id"])
            blocks = blocks[1::2]
        return [[line.rstrip() for line in block.splitlines()] for block in blocks]

    if p["id"] == "guillaume-apollinaire-le-pont-mirabeau":
        return manuscript(folder / "recueilpoetique_alcools.xml")
    if p["author"] == "Louise Labé":
        lines = (folder / "labeSonnets.txt").read_text(encoding="utf8").splitlines()
        start, end = p["source"].split("#L")[1].split("-L")
        return [lines[int(start)-1:int(end)]]

    if "French Poetry Corpus" in p["edition"]:
        author = p["author"].removeprefix("Guillaume ").replace("Éluard", "Eluard")
        book, title = p["edition"].split(" · ")[-2:]
        versions = corpus[author][book]["poems"]
        matches = [v for k, v in versions.items() if k.strip() == title]
        check(len(matches) == 1, p["id"])
        raw = matches[0].strip()
        if "excerptLines" in p:
            first, last = p["excerptLines"]
            raw = "\n".join(raw.splitlines()[first - 1:last])
    else:
        number = p["source"].split("/")[-1]
        encoding = "latin1" if number in ("12246", "17941", "8591", "15112", "18061") else "utf8"
        path = next(folder.glob(number + "-*.txt"))
        lines = path.read_text(encoding=encoding).splitlines(keepends=True)
        if number == "12246":
            raw = "".join(lines[1823:1849]+["\n"]+lines[1852:1856])
        else:
            start, end = map(int, p["edition"].split("lignes ")[1].split("–"))
            # Les premières éditions indexées incluent le titre à la première ligne.
            offset = start if number in ("55554", "68327", "17941") else start - 1
            raw = "".join(l for l in lines[offset:end] if "[Illustration]" not in l)
            if number == "18061":
                raw = re.sub(r"[ ]{2,}\d+$", "", raw, flags=re.MULTILINE)
        raw = textwrap.dedent(raw).strip("\n").replace("_", "")
    blocks = re.split(r"\n[ \t]*\n(?:[ \t]*\n)*", raw)
    stanzas = [[v.rstrip() for v in b.splitlines()] for b in blocks]
    return stanzas


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    corpus = json.loads((folder / "French_poetry_corpus.json").read_text(encoding="utf8"))
    poems = read("poems")
    initial = {p["id"]: p["text"] for p in read("initial")}
    for p in poems:
        if p["id"] == "charles-baudelaire-enivrez-vous":
            source = (folder / "Baudelaire_Enivrez-vous.md").read_text(encoding="utf8").strip()
            check(p.get("form") == "prose" and
                  "\n\n".join(" ".join(s) for s in p["stanzas"]) == source, p["id"])
            continue
        if p["id"] in initial:
            reference = [s.splitlines() for s in initial[p["id"]].split("\n\n")]
        else:
            reference = extract(p, folder, corpus)
        check(reference == p["stanzas"], p["id"])
    print(len(poems) - len(initial), "transcriptions conformes et", len(initial), "textes historiques identiques")
