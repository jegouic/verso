"""Comparer les textes à leurs transcriptions téléchargées séparément."""
import json
import re
import sys
import textwrap
from pathlib import Path
from validate import check, read

folder = Path(sys.argv[1])
corpus = json.loads((folder / "French_poetry_corpus.json").read_text(encoding="utf8"))
poems = read("poems")
for p in poems:
    if "French Poetry Corpus" in p["edition"]:
        author = p["author"].removeprefix("Guillaume ")
        book, title = p["edition"].split(" · ")[-2:]
        versions = corpus[author][book]["poems"]
        matches = [v for k, v in versions.items() if k.strip() == title]
        check(len(matches) == 1, p["id"])
        raw = matches[0].strip()
    else:
        number = p["source"].split("/")[-1]
        encoding = "latin1" if number in ("12246", "17941") else "utf8"
        path = next(folder.glob(number + "-*.txt"))
        lines = path.read_text(encoding=encoding).splitlines(keepends=True)
        if number == "12246":
            raw = "".join(lines[1823:1849]+["\n"]+lines[1852:1856])
        else:
            start, end = map(int, p["edition"].split("lignes ")[1].split("–"))
            raw = "".join(l for l in lines[start:end] if "[Illustration]" not in l)
        raw = textwrap.dedent(raw).strip("\n").replace("_", "")
    blocks = re.split(r"\n[ \t]*\n(?:[ \t]*\n)*", raw)
    stanzas = [[v.rstrip() for v in b.splitlines()] for b in blocks]
    check(stanzas == p["stanzas"], p["id"])
print(len(poems), "textes conformes aux transcriptions de référence")
