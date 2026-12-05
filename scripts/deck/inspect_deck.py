"""Lists a deck's structure, like get_metadata for Figma: every slide with its
title, ground and notes; every shape with its name, position and size in px;
every text run with its font, size, weight and color; then the deck checks
from pptx.md.

    .venv-deck/bin/python scripts/deck/inspect_deck.py deck.pptx [--present]

--present also checks that every slide has speaker notes (for a deck a
speaker will show, not a pre-read). Read-only. Works on any .pptx, including
source decks not built with thrive_deck.py. Exit code 1 if a check fails.
"""
import sys

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from pptx.oxml.ns import qn

EMU_PER_PX = 9525
FLAT_AREA = 0.8      # a picture covering this much of the slide is a full-bleed image
DARK_LUMINANCE = 0.25
MAX_DARK_RUN = 2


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


def _luminance(hex_color):
    def channel(v):
        v = v / 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (int(hex_color[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)


def ground(prs, slide):
    """The slide's ground color as hex, from a solid background or a solid
    full-bleed rectangle at the back. None if it can't tell (picture,
    gradient, theme)."""
    color = None
    bg = slide._element.cSld.find(qn("p:bg"))
    if bg is not None:
        clr = bg.find(f"{qn('p:bgPr')}/{qn('a:solidFill')}/{qn('a:srgbClr')}")
        if clr is not None:
            color = clr.get("val")
    for shape in slide.shapes:
        if shape.shape_type == MSO_SHAPE_TYPE.AUTO_SHAPE and shape.left is not None \
                and shape.left <= 0 and shape.top <= 0 \
                and shape.width >= prs.slide_width and shape.height >= prs.slide_height:
            clr = shape._element.find(f"{qn('p:spPr')}/{qn('a:solidFill')}/{qn('a:srgbClr')}")
            if clr is not None:
                color = clr.get("val")
    return color


def live_text(slide):
    return any(shape.has_text_frame and shape.text_frame.text.strip() for shape in slide.shapes)


def title_text(slide):
    title = slide.shapes.title
    return title.text_frame.text.strip() if title is not None and title.has_text_frame else ""


def notes_text(slide):
    return slide.notes_slide.notes_text_frame.text.strip() if slide.has_notes_slide else ""


def slide_checks(prs, use=None):
    """The deck checks from pptx.md. use="present" also needs speaker notes."""
    found = []
    area = prs.slide_width * prs.slide_height
    dark_run = []
    for n, slide in enumerate(prs.slides, 1):
        pictures = [s for s in slide.shapes if s.shape_type == MSO_SHAPE_TYPE.PICTURE]
        big = [p for p in pictures if p.width and p.height and p.width * p.height >= FLAT_AREA * area]
        if not live_text(slide):
            found.append(f"slide {n}: no live text" + (" (the slide is one flat picture)" if big else ""))
        if not title_text(slide):
            found.append(f"slide {n}: no slide title; put the headline in the title placeholder")
        if use == "present" and not notes_text(slide):
            found.append(f"slide {n}: no speaker notes (deck is for presenting)")
        color = ground(prs, slide)
        if color is not None and _luminance(color) < DARK_LUMINANCE:
            dark_run.append(n)
            if len(dark_run) == MAX_DARK_RUN + 1:
                found.append(f"slides {dark_run[0]}–{n}: more than {MAX_DARK_RUN} dark slides in a row")
        else:
            dark_run = []
    return found


def main(path, use=None):
    prs = Presentation(path)
    print(f"{path}: {px(prs.slide_width)} x {px(prs.slide_height)} px, {len(prs.slides)} slides")
    for n, slide in enumerate(prs.slides, 1):
        color = ground(prs, slide)
        print(f"\nslide {n}: {slide.name or '(no name)'} | layout {slide.slide_layout.name}"
              f" | ground {'#' + color if color else 'unknown'}")
        print(f"  title: {title_text(slide) or '(none)'}")
        for shape in slide.shapes:
            kind = shape.shape_type
            line = f"  {shape.name} | {kind} | x {px(shape.left)} y {px(shape.top)} w {px(shape.width)} h {px(shape.height)}"
            if kind == MSO_SHAPE_TYPE.PICTURE:
                alt = shape._element.nvPicPr.cNvPr.get("descr", "")
                line += f' | alt "{alt}"' if alt else " | no alt text"
            try:
                target = shape.click_action.target_slide
            except (AttributeError, KeyError, ValueError):
                target = None
            if target is not None:
                line += f" | links to slide {prs.slides.index(target) + 1}"
            print(line)
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    for run in para.runs:
                        if run.text:
                            print(run_line(run))
        if notes_text(slide):
            print(f"  notes: {notes_text(slide)[:200]}")
    found = slide_checks(prs, use)
    print("\nchecks: " + ("pass" if not found else "fail"))
    for item in found:
        print(f"  {item}")
    return 1 if found else 0


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--present"]
    if len(args) != 1:
        sys.exit(__doc__)
    sys.exit(main(args[0], "present" if "--present" in sys.argv else None))
