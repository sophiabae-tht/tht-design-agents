"""Checks the fonts PowerPoint actually drew, from the PDF it saved.

    .venv-deck/bin/python scripts/deck/fontcheck.py deck.pdf

Pass: every page is 1920 x 1080 (1440 x 810 pt) and uses only General Sans
Medium (the library's Regular, 500) or General Sans Semibold (the library's
Bold, 600). Anything else (Calibri, General Sans Variable, another General Sans
weight, any fallback) fails with the slide number. Exit code 1 on fail.
"""
import json
import sys

from pypdf import PdfReader

ALLOWED = {
    "GeneralSans-Medium": "Regular (Medium 500)",
    "GeneralSans-Semibold": "Bold (Semibold 600)",
}


def page_fonts(page):
    names = set()
    resources = page.get("/Resources") or {}
    fonts = resources.get("/Font") or {}
    for ref in fonts.values():
        font = ref.get_object()
        base = str(font.get("/BaseFont", "")).lstrip("/")
        names.add(base.split("+", 1)[-1])
    xobjects = resources.get("/XObject") or {}
    for ref in xobjects.values():
        obj = ref.get_object()
        if obj.get("/Subtype") == "/Form":
            names |= page_fonts(obj)
    return names


def main(path):
    reader = PdfReader(path)
    slides, fails = [], []
    for n, page in enumerate(reader.pages, 1):
        w, h = float(page.mediabox.width), float(page.mediabox.height)
        names = sorted(page_fonts(page))
        bad = [name for name in names if name not in ALLOWED]
        if (round(w), round(h)) != (1440, 810):
            fails.append(f"slide {n}: page is {w:g} x {h:g} pt, not 1440 x 810 (1920 x 1080 px)")
        for name in bad:
            fails.append(f"slide {n}: font {name} is not General Sans Medium or Semibold")
        slides.append({"slide": n, "weights": sorted({ALLOWED[x] for x in names if x in ALLOWED}), "other_fonts": bad})
    print(json.dumps({"pdf": path, "result": "fail" if fails else "pass", "fails": fails, "slides": slides}, indent=1))
    return 1 if fails else 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    sys.exit(main(sys.argv[1]))
