"""Lists a deck's structure, like get_metadata for Figma: every slide, every
shape with its name, position and size in px, and every text run with its
font, size, weight and color.

    .venv-deck/bin/python scripts/deck/inspect_deck.py deck.pptx

Read-only. Works on any .pptx, including source decks not built with
thrive_deck.py.
"""
import sys

from pptx import Presentation
from pptx.oxml.ns import qn

EMU_PER_PX = 9525


def px(emu):
    return "?" if emu is None else f"{emu / EMU_PER_PX:g}"


def run_line(run):
    rpr = run._r.find(qn("a:rPr"))
    latin = rpr.find(qn("a:latin")) if rpr is not None else None
    face = latin.get("typeface") if latin is not None else "theme font"
    sz = rpr.get("sz") if rpr is not None else None
    size = f"{int(sz) / 75:g}px" if sz else "inherited size"
    weight = ", PowerPoint Bold on" if run.font.bold else ""
    color = "inherited color"
    try:
        if run.font.color and run.font.color.type is not None:
            color = f"#{run.font.color.rgb}"
    except AttributeError:
        color = "theme color"
    spc = rpr.get("spc") if rpr is not None else None
    extra = f", spacing {int(spc) / 75:g}px" if spc else ""
    caps = ", all caps" if rpr is not None and rpr.get("cap") == "all" else ""
    return f'      "{run.text}" | {face} {size}, {color}{extra}{caps}{weight}'


def main(path):
    prs = Presentation(path)
    print(f"{path}: {px(prs.slide_width)} x {px(prs.slide_height)} px, {len(prs.slides)} slides")
    for n, slide in enumerate(prs.slides, 1):
        print(f"\nslide {n}: {slide.name or '(no name)'} | layout {slide.slide_layout.name}")
        for shape in slide.shapes:
            kind = shape.shape_type
            print(f"  {shape.name} | {kind} | x {px(shape.left)} y {px(shape.top)} w {px(shape.width)} h {px(shape.height)}")
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    for run in para.runs:
                        if run.text:
                            print(run_line(run))
        if slide.has_notes_slide and slide.notes_slide.notes_text_frame.text.strip():
            print(f"  notes: {slide.notes_slide.notes_text_frame.text.strip()[:200]}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
