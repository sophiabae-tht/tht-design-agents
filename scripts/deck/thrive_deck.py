"""Thrive deck helper: build 1920 x 1080 .pptx decks that follow
.claude/skills/collateral-standards/pptx.md.

Positions and sizes are in px on the 1920 x 1080 slide (1 px = 0.75 pt).
Type is General Sans, static files, at the Design Library weights: the
library's Regular (500) is the "General Sans Medium" face, its Bold (600) the
"General Sans Semibold" face. Each style in DECK_STYLES has its weight; bold=
overrides it. PowerPoint can't draw General Sans Variable at those weights, so
decks use the static files of the same typeface.

    import sys; sys.path.insert(0, "scripts/deck")
    from thrive_deck import (new_deck, blank_slide, chrome, text, rect, image,
                             background, notes, link, save, MARGIN, CONTENT_TOP)

    prs = new_deck()
    s = blank_slide(prs, "coverSlide")
    chrome(s, logo="logo.png", context="December 7 working session", page="01")
    text(s, "Stay connected.", "display", x=MARGIN, y=CONTENT_TOP, w=1200,
         title=True, name="coverTitle")
    notes(s, "Open with the one promise: a phone that keeps members reachable.")
    save(prs, "decks/DES-123/salesDeck_v1/system.pptx", use="present")

save() needs decisions.md (the decision log) next to the deck, and refuses a
deck that breaks the rules in problems().

Run with the deck venv: .venv-deck/bin/python your_build_script.py
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.oxml.ns import qn
from pptx.util import Emu, Pt

sys.path.insert(0, str(Path(__file__).resolve().parent))
from inspect_deck import slide_checks  # noqa: E402

# Library weight -> the static General Sans face PowerPoint draws for it.
REGULAR = "General Sans Medium"    # library Regular, 500
BOLD = "General Sans Semibold"     # library Bold, 620/600
FONTS = {REGULAR, BOLD}
SLIDE_W, SLIDE_H = 1920, 1080
EMU_PER_PX = 9525

# Layout grid (px, on the spacing scale).
MARGIN = 96         # left and right margin
CHROME_TOP = 64     # top of the chrome band
CHROME_H = 32       # chrome band height (logo height)
CONTENT_TOP = 160   # first line of slide content, below the chrome band
CONTENT_W = SLIDE_W - 2 * MARGIN

# Deck type scale (proposed, pending the Design Library): name ->
# (size px, line height px, letter spacing as % of size, bold?, all caps?).
DECK_STYLES = {
    "display":    (128, 132, -3.0, True, False),
    "heading1":   (76, 84, -2.0, True, False),
    "heading2":   (48, 56, -1.5, True, False),
    "heading3":   (32, 40, -1.0, True, False),
    "bodyLarge":  (30, 42, -0.5, False, False),
    "body":       (24, 34, 0.0, False, False),
    "bodySmall":  (20, 28, 0.0, False, False),
    "statXL":     (168, 160, -4.0, True, False),
    "statL":      (104, 104, -3.0, True, False),
    "statM":      (64, 68, -2.0, True, False),
    "statLabel":  (22, 30, 0.0, False, False),
    "eyebrow":    (16, 22, 16.0, True, True),
    "footnote":   (15, 22, 0.0, False, False),
    "nav":        (14, 20, 0.0, False, False),
}

# Design Library text color variables.
COLORS = {
    "text/strong": "1F2247",
    "text/weak": "565A86",
    "text/weaker": "696D9B",
    "text/brand": "4754EB",
    "white": "FFFFFF",
}

ALIGN = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT}
CAMEL = re.compile(r"^[a-z][A-Za-z0-9]*$")
DECK_PATH = re.compile(r"(^|/)decks/[^/]+/[a-z][A-Za-z0-9]*_v\d+[a-z]?/[a-z][A-Za-z0-9-]*\.pptx$")
USES = {"present", "read"}


def px(value: float) -> Emu:
    return Emu(round(value * EMU_PER_PX))


def _hex(color: str) -> str:
    value = COLORS.get(color, color).lstrip("#").upper()
    if not re.fullmatch(r"[0-9A-F]{6}", value):
        raise ValueError(f"color must be a library text color or a hex value, got {color!r}")
    return value


def _name(name: str, kind="layer") -> None:
    if not CAMEL.match(name):
        raise ValueError(f"{kind} name must be camelCase, got {name!r}")


def _set_font(rpr, face: str = REGULAR) -> None:
    for tag in ("a:latin", "a:ea", "a:cs"):
        el = rpr.find(qn(tag))
        if el is None:
            el = rpr.makeelement(qn(tag), {})
            rpr.append(el)
        el.set("typeface", face)


def _theme_fonts(part) -> None:
    """Point a theme's heading and body fonts at General Sans, so nothing
    falls back to Calibri (bullets, empty lines, new text boxes, notes)."""
    theme = part.part_related_by(RT.THEME)
    xml = theme.blob.decode("utf-8")
    for kind, face in (("major", BOLD), ("minor", REGULAR)):
        xml = re.sub(
            rf'(<a:{kind}Font>\s*<a:latin typeface=")[^"]*(")',
            lambda m: m.group(1) + face + m.group(2),
            xml,
        )
    theme._blob = xml.encode("utf-8")


def _style(style: str, bold):
    if style not in DECK_STYLES:
        raise ValueError(f"style must be one of {', '.join(DECK_STYLES)}, got {style!r}")
    size, line, tracking, style_bold, caps = DECK_STYLES[style]
    face = BOLD if (style_bold if bold is None else bold) else REGULAR
    return size, line, tracking, face, caps


def _run(para, value: str, style: str, *, bold=None, color="text/strong"):
    """One run in a deck style, on an existing paragraph."""
    size, line, tracking, face, caps = _style(style, bold)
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
    if tracking:
        rpr.set("spc", str(round(size * tracking / 100 * 0.75 * 100)))
    if caps:
        rpr.set("cap", "all")
    end = para._p.get_or_add_endParaRPr()
    end.set("sz", str(round(size * 0.75 * 100)))
    _set_font(end, face)
    return run


def _frame(frame, align="left"):
    frame.word_wrap = True
    frame.auto_size = MSO_AUTO_SIZE.NONE
    frame.vertical_anchor = MSO_ANCHOR.TOP
    frame.margin_left = frame.margin_right = frame.margin_top = frame.margin_bottom = 0


def new_deck(template: str | None = None):
    """A 1920 x 1080 deck, from a Thrive master template if one is given."""
    prs = Presentation(template) if template else Presentation()
    if not template:
        prs.slide_width, prs.slide_height = px(SLIDE_W), px(SLIDE_H)
    _theme_fonts(prs.slide_master.part)
    _theme_fonts(prs.notes_master.part)
    return prs


def blank_slide(prs, name: str):
    """A slide with only a title placeholder. Fill it with text(..., title=True)
    on the slide's headline: the title is what screen readers, the outline and
    PowerPoint's slide list show. Appendix slides are named appendix*."""
    _name(name, "slide")
    layouts = {layout.name.lower(): layout for layout in prs.slide_layouts}
    layout = layouts.get("title only")
    if layout is None:
        raise ValueError("the template has no 'Title Only' layout; every slide needs a title placeholder")
    slide = prs.slides.add_slide(layout)
    slide.name = name
    return slide


def text(slide, content, style: str, *, x, y, w, h=None, bold=None,
         color="text/strong", align="left", title=False, name: str):
    """A text box in one deck style. content is a string, or a list of
    paragraphs. Each style has its weight; bold=True/False overrides it.
    title=True puts the text in the slide's title placeholder (once per slide,
    on the headline)."""
    _name(name)
    _, line, *_ = _style(style, bold)
    paragraphs = [content] if isinstance(content, str) else list(content)
    height = h if h is not None else line * max(1, len(paragraphs))
    if title:
        box = slide.shapes.title
        if box is None:
            raise ValueError("this slide has no title placeholder; make it with blank_slide()")
        if box.has_text_frame and box.text_frame.text.strip():
            raise ValueError(f"slide {slide.name} already has a title")
        box.left, box.top, box.width, box.height = px(x), px(y), px(w), px(height)
    else:
        box = slide.shapes.add_textbox(px(x), px(y), px(w), px(height))
    box.name = name
    frame = box.text_frame
    _frame(frame)
    for i, value in enumerate(paragraphs):
        para = frame.paragraphs[0] if i == 0 else frame.add_paragraph()
        para.alignment = ALIGN[align]
        _run(para, value, style, bold=bold, color=color)
    return box


def rect(slide, *, x, y, w, h, fill: str, name: str):
    """A plain filled rectangle with no outline. fill is a hex value."""
    _name(name)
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


def image(slide, path: str, *, x, y, w=None, h=None, alt: str = "", name: str):
    """A picture. alt is its alt text: describe what it shows, or pass
    alt="" only for a decorative image."""
    _name(name)
    pic = slide.shapes.add_picture(
        str(path), px(x), px(y),
        px(w) if w is not None else None,
        px(h) if h is not None else None,
    )
    pic.name = name
    pic._element.nvPicPr.cNvPr.set("descr", alt)
    return pic


def background(slide, fill: str):
    """Solid slide background (hex). The ground-rhythm check reads it."""
    bg = slide.background.fill
    bg.solid()
    bg.fore_color.rgb = RGBColor.from_string(_hex(fill))


def chrome(slide, *, logo: str, context: str, page: str, section: str | None = None,
           sections=("Engagement", "Quality", "Retention", "Alignment"), dark=False):
    """The standard top band, the same place on every slide: logo, a divider,
    the context line, the section nav (current section in Bold) and the page
    number. logo is the approved logo artwork as a PNG at 2x (the reversed one
    when dark=True). page is "01"... in the main deck and "A1"... in the
    appendix. Pass sections=() for a deck without sections."""
    strong = "white" if dark else "text/strong"
    quiet = "white" if dark else "text/weaker"
    pic = image(slide, logo, x=MARGIN, y=CHROME_TOP, h=CHROME_H, alt="Thrive Mobile", name="chromeLogo")
    divider_x = MARGIN + round(pic.width / EMU_PER_PX) + 24
    rect(slide, x=divider_x, y=CHROME_TOP, w=1, h=CHROME_H, fill=_hex(quiet), name="chromeDivider")
    text_y = CHROME_TOP + (CHROME_H - DECK_STYLES["nav"][1]) // 2
    text(slide, context, "nav", x=divider_x + 24, y=text_y, w=720, color=quiet, name="chromeContext")
    page_w = 64
    text(slide, page, "nav", x=SLIDE_W - MARGIN - page_w, y=text_y, w=page_w, color=strong,
         align="right", name="chromePage")
    if sections:
        if section is not None and section not in sections:
            raise ValueError(f"section {section!r} is not one of {sections}")
        nav_w = 720
        box = slide.shapes.add_textbox(px(SLIDE_W - MARGIN - page_w - 48 - nav_w), px(text_y),
                                       px(nav_w), px(DECK_STYLES["nav"][1]))
        box.name = "chromeNav"
        _frame(box.text_frame)
        para = box.text_frame.paragraphs[0]
        para.alignment = PP_ALIGN.RIGHT
        for i, item in enumerate(sections):
            if i:
                _run(para, " ", "nav", color=quiet)  # em space between items
            current = item == section
            _run(para, item, "nav", bold=current, color=strong if current else quiet)
    return pic


def notes(slide, content: str):
    """Speaker notes, in plain language."""
    frame = slide.notes_slide.notes_text_frame
    frame.text = content
    for para in frame.paragraphs:
        for run in para.runs:
            _set_font(run._r.get_or_add_rPr(), REGULAR)


def link(shape, target_slide):
    """Make a shape jump to another slide when clicked, for example a
    "See A3" footnote on a main slide pointing at its appendix slide."""
    shape.click_action.target_slide = target_slide
    return shape


def problems(prs, use: str) -> list[str]:
    """Everything save() refuses. use is "present" (shown by a speaker: every
    slide needs speaker notes) or "read" (a pre-read; notes optional)."""
    if use not in USES:
        raise ValueError(f"use must be 'present' or 'read', got {use!r}")
    sizes = {round(spec[0] * 0.75 * 100): name for name, spec in DECK_STYLES.items()}
    found = list(slide_checks(prs, use))
    for n, slide in enumerate(prs.slides, 1):
        if not any(shape.name == "chromePage" for shape in slide.shapes):
            found.append(f"slide {n}: no chrome band; add chrome()")
        heroes = {"display/heading1": 0, "statXL": 0}
        for shape in slide.shapes:
            if not shape.has_text_frame:
                continue
            shape_styles = set()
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
                    sz = int(rpr.get("sz")) if rpr is not None and rpr.get("sz") else None
                    if sz not in sizes:
                        found.append(f"slide {n} {shape.name}: size {sz} is not a deck style on {run.text[:30]!r}")
                    else:
                        shape_styles.add(sizes[sz])
            if shape_styles & {"display", "heading1"}:
                heroes["display/heading1"] += 1
            if "statXL" in shape_styles:
                heroes["statXL"] += 1
        for kind, count in heroes.items():
            if count > 1:
                found.append(f"slide {n}: {count} {kind} blocks; one hero per slide")
    return found


def save(prs, path: str, *, use: str, allow_problems=False) -> Path:
    """Save to decks/[project]/[typeOfWork]_v[n]/[direction].pptx. Never
    overwrites. Needs decisions.md in the same folder."""
    out = Path(path)
    if not DECK_PATH.search(out.as_posix()):
        raise ValueError(f"deck path must be decks/[project]/[typeOfWork]_v[n]/[direction].pptx, got {path}")
    if out.exists():
        raise FileExistsError(f"{out} exists. Revisions are new versions: use the next _v[n].")
    if not (out.parent / "decisions.md").exists():
        raise FileNotFoundError(f"write {out.parent / 'decisions.md'} first: the deck's decision log (see pptx.md)")
    issues = problems(prs, use)
    if issues and not allow_problems:
        raise ValueError("deck breaks the deck rules:\n" + "\n".join(issues))
    out.parent.mkdir(parents=True, exist_ok=True)
    prs.save(out)
    print(f"saved {out}")
    return out
