"""Thrive deck helper: build 1920 x 1080 .pptx decks that follow
.claude/skills/collateral-standards/pptx.md.

Positions and sizes are in px on the 1920 x 1080 slide (1 px = 0.75 pt).
Type is General Sans, static files, at the Design Library weights:
bold=False is the library's Regular (500, the "General Sans Medium" face),
bold=True is the library's Bold (600, the "General Sans Semibold" face).
PowerPoint can't draw General Sans Variable at those weights, so decks use the
static files of the same typeface.

    import sys; sys.path.insert(0, "scripts/deck")
    from thrive_deck import new_deck, blank_slide, text, rect, image, save

    prs = new_deck()
    s = blank_slide(prs, "coverSlide")
    text(s, "Stay connected", "display", x=96, y=96, w=1200, bold=True, name="coverTitle")
    text(s, "A free phone and plan for members.", "heading3", x=96, y=200, w=1200, name="coverSubtitle")
    save(prs, "decks/DES-123/salesDeck_v1/system.pptx")

Run with the deck venv: .venv-deck/bin/python your_build_script.py
"""
from __future__ import annotations

import re
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.text import MSO_AUTO_SIZE, PP_ALIGN
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.oxml.ns import qn
from pptx.util import Emu, Pt

# Library weight -> the static General Sans face PowerPoint draws for it.
REGULAR = "General Sans Medium"    # library Regular, 500
BOLD = "General Sans Semibold"     # library Bold, 620/600
FONTS = {REGULAR, BOLD}
SLIDE_W, SLIDE_H = 1920, 1080
EMU_PER_PX = 9525

# Design Library Typography, Desktop scale (px): size, line height, letter spacing.
STYLES = {
    "display": (56, 64, -1.0),
    "heading1": (40, 48, -0.5),
    "heading2": (32, 40, 0.0),
    "heading3": (24, 32, 0.0),
    "heading4": (20, 28, 0.0),
    "small": (16, 24, 0.0),
    "tiny": (14, 20, 0.0),
    "uppercase": (11, 14, 0.3),
}

# Design Library text color variables.
COLORS = {
    "text/strong": "1F2247",
    "text/weak": "565A86",
    "text/weaker": "696D9B",
    "text/brand": "4754EB",
}

ALIGN = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT}
CAMEL = re.compile(r"^[a-z][A-Za-z0-9]*$")
DECK_PATH = re.compile(r"(^|/)decks/[^/]+/[a-z][A-Za-z0-9]*_v\d+[a-z]?/[a-z][A-Za-z0-9-]*\.pptx$")


def px(value: float) -> Emu:
    return Emu(round(value * EMU_PER_PX))


def _hex(color: str) -> str:
    value = COLORS.get(color, color).lstrip("#").upper()
    if not re.fullmatch(r"[0-9A-F]{6}", value):
        raise ValueError(f"color must be a library text color or a hex value, got {color!r}")
    return value


def _set_font(rpr, face: str = REGULAR) -> None:
    for tag in ("a:latin", "a:ea", "a:cs"):
        el = rpr.find(qn(tag))
        if el is None:
            el = rpr.makeelement(qn(tag), {})
            rpr.append(el)
        el.set("typeface", face)


def _theme_fonts(prs) -> None:
    """Point the theme's heading and body fonts at General Sans, so nothing
    falls back to Calibri (bullets, empty lines, new text boxes)."""
    theme = prs.slide_master.part.part_related_by(RT.THEME)
    xml = theme.blob.decode("utf-8")
    for kind, face in (("major", BOLD), ("minor", REGULAR)):
        xml = re.sub(
            rf'(<a:{kind}Font>\s*<a:latin typeface=")[^"]*(")',
            lambda m: m.group(1) + face + m.group(2),
            xml,
        )
    theme._blob = xml.encode("utf-8")


def new_deck(template: str | None = None):
    """A 1920 x 1080 deck, from a Thrive master template if one is given."""
    prs = Presentation(template) if template else Presentation()
    if not template:
        prs.slide_width, prs.slide_height = px(SLIDE_W), px(SLIDE_H)
    _theme_fonts(prs)
    return prs


def blank_slide(prs, name: str):
    if not CAMEL.match(name):
        raise ValueError(f"slide name must be camelCase, got {name!r}")
    layouts = {layout.name.lower(): layout for layout in prs.slide_layouts}
    layout = layouts.get("blank") or prs.slide_layouts[len(prs.slide_layouts) - 1]
    slide = prs.slides.add_slide(layout)
    slide.name = name
    return slide


def text(slide, content, style: str, *, x, y, w, h=None, bold=False,
         color="text/strong", align="left", name: str):
    """A text box in one library text style. content is a string or a list of
    paragraphs. bold=False is the library's Regular weight, bold=True its Bold."""
    if style not in STYLES:
        raise ValueError(f"style must be one of {', '.join(STYLES)}, got {style!r}")
    if not CAMEL.match(name):
        raise ValueError(f"layer name must be camelCase, got {name!r}")
    size, line, spacing = STYLES[style]
    face = BOLD if bold else REGULAR
    paragraphs = [content] if isinstance(content, str) else list(content)
    height = h if h is not None else line * max(1, len(paragraphs))
    box = slide.shapes.add_textbox(px(x), px(y), px(w), px(height))
    box.name = name
    frame = box.text_frame
    frame.word_wrap = True
    frame.auto_size = MSO_AUTO_SIZE.NONE
    frame.margin_left = frame.margin_right = frame.margin_top = frame.margin_bottom = 0
    for i, value in enumerate(paragraphs):
        para = frame.paragraphs[0] if i == 0 else frame.add_paragraph()
        para.alignment = ALIGN[align]
        para.line_spacing = Pt(line * 0.75)
        run = para.add_run()
        run.text = value
        font = run.font
        font.name = face
        font.size = Pt(size * 0.75)
        font.bold = False  # the weight comes from the face, never from PowerPoint's Bold
        font.color.rgb = RGBColor.from_string(_hex(color))
        rpr = run._r.get_or_add_rPr()
        _set_font(rpr, face)
        if spacing:
            rpr.set("spc", str(round(spacing * 0.75 * 100)))
        if style == "uppercase":
            rpr.set("cap", "all")
        end = para._p.get_or_add_endParaRPr()
        end.set("sz", str(round(size * 0.75 * 100)))
        _set_font(end, face)
    return box


def rect(slide, *, x, y, w, h, fill: str, name: str):
    """A plain filled rectangle with no outline. fill is a hex value."""
    if not CAMEL.match(name):
        raise ValueError(f"layer name must be camelCase, got {name!r}")
    from pptx.enum.shapes import MSO_SHAPE

    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, px(x), px(y), px(w), px(h))
    shape.name = name
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor.from_string(_hex(fill))
    shape.line.fill.background()
    shape.shadow.inherit = False
    if shape.has_text_frame:
        for para in shape.text_frame.paragraphs:
            _set_font(para._p.get_or_add_endParaRPr())
    return shape


def image(slide, path: str, *, x, y, w=None, h=None, name: str):
    if not CAMEL.match(name):
        raise ValueError(f"layer name must be camelCase, got {name!r}")
    pic = slide.shapes.add_picture(
        str(path), px(x), px(y),
        px(w) if w is not None else None,
        px(h) if h is not None else None,
    )
    pic.name = name
    return pic


def problems(prs) -> list[str]:
    """Every run must be General Sans Medium or Semibold, not bolded by
    PowerPoint, at a library size."""
    sizes = {round(size * 0.75 * 100) for size, _, _ in STYLES.values()}
    found = []
    for n, slide in enumerate(prs.slides, 1):
        for shape in slide.shapes:
            if not shape.has_text_frame:
                continue
            for para in shape.text_frame.paragraphs:
                for run in para.runs:
                    if not run.text.strip():
                        continue
                    rpr = run._r.find(qn("a:rPr"))
                    latin = rpr.find(qn("a:latin")) if rpr is not None else None
                    face = latin.get("typeface") if latin is not None else None
                    if face not in FONTS:
                        found.append(f"slide {n} {shape.name}: font {face or 'not set'} on {run.text[:30]!r}")
                    if rpr is not None and rpr.get("b") == "1":
                        found.append(f"slide {n} {shape.name}: PowerPoint Bold is on; use the Semibold face instead, on {run.text[:30]!r}")
                    sz = rpr.get("sz") if rpr is not None else None
                    if sz is None or int(sz) not in sizes:
                        found.append(f"slide {n} {shape.name}: size {sz} is not a library size on {run.text[:30]!r}")
    return found


def save(prs, path: str, *, allow_problems=False) -> Path:
    """Save to decks/[project]/[typeOfWork]_v[n]/[direction].pptx. Never overwrites."""
    out = Path(path)
    if not DECK_PATH.search(out.as_posix()):
        raise ValueError(f"deck path must be decks/[project]/[typeOfWork]_v[n]/[direction].pptx, got {path}")
    if out.exists():
        raise FileExistsError(f"{out} exists. Revisions are new versions: use the next _v[n].")
    issues = problems(prs)
    if issues and not allow_problems:
        raise ValueError("deck breaks the type rules:\n" + "\n".join(issues))
    out.parent.mkdir(parents=True, exist_ok=True)
    prs.save(out)
    print(f"saved {out}")
    return out
