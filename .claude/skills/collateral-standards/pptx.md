# PowerPoint decks (.pptx)

Rules for decks built as native .pptx files and checked in Microsoft PowerPoint. They sit beside the Figma rules in `SKILL.md`, not on top of them:

- **Same for both:** accessibility, plain language, client rules and required language, "(TTY: 711)", devices, the naming rule, never overwriting a version, the definition of done.
- **Different for decks:** where the file lives, how it's built and checked, the type scale and weights, the slide structure (chrome, titles, notes, appendix) and the decision log. Where this file and the Figma rules disagree, this file wins for decks and `SKILL.md` wins for everything built in Figma.

Where these rules come from: the study of the UHC pre-read redesign, `references/notes/261205-deck-translation.md`. Sophia approved them for decks on 2026-12-05.

## Where decks live

- **Work files:** `decks/[project]/[typeOfWork]_v[n]/[direction].pptx` in this repo (git-ignored). `[project]` is the Linear ticket ID, or a short camelCase name when there's no ticket. Example: `decks/DES-123/salesDeck_v1/system.pptx`.
- **Build scripts:** each deck is built by a script saved next to it, `build_[direction].py`, so the next version can start from it.
- **Decision log:** `decisions.md` in the same folder (see Decision log below). `save()` won't save a deck without it.
- **Revisions** go in a new folder, `_v[n+1]` (or `_v[N][a/b]` by the naming rule), from a copy of the last build script and decision log. Never overwrite. `save()` refuses to overwrite an existing file.
- **Source decks:** a local path given as `deck=<path>`. A deck that lives on SharePoint, OneDrive or Teams is downloaded by Sophia into `decks/[project]/source/`. Agents read source decks and never edit them in place.
- **Nothing is uploaded.** Agents never put a deck on SharePoint, OneDrive, Teams, email or Slack. Sophia does that.

## Tools

Run `scripts/deck/setup.sh` once on a new Mac. It builds `.venv-deck/`.

| Tool | Use |
|---|---|
| `scripts/deck/thrive_deck.py` | The build helper: `new_deck`, `blank_slide`, `chrome`, `text`, `rect`, `image`, `background`, `notes`, `link`, `save`. It only allows deck text styles, camelCase names and the two General Sans faces, and `save()` refuses a deck that fails the checks below. Run build scripts with `.venv-deck/bin/python`. |
| `scripts/deck/render.sh <deck.pptx> [out-dir]` | Opens the deck in PowerPoint, saves PowerPoint's own PDF, renders one 1920 px PNG per slide (`[name]_png/slide-NN.png`), then runs the font check. This is the screenshot for decks: judge what PowerPoint draws, not what the script meant. Renders one deck at a time. |
| `scripts/deck/inspect_deck.py <deck.pptx> [--present]` | The deck's structure: each slide's title, ground and notes; shape names, positions and sizes in px; alt text and slide links; every text run's font, size, weight and color. Ends with the deck checks (pass or fail). `--present` adds the speaker-notes check. The deck version of `get_metadata`. Read-only, works on any deck, including source decks. |
| `scripts/deck/fontcheck.py <deck.pdf>` | Lists the fonts PowerPoint drew per slide. Fails on any font that isn't General Sans Medium or Semibold, and on any page that isn't 1920 × 1080. |

## Format and grid

- 1920 × 1080 px, 16:9 (20 × 11.25 in). 1 px = 0.75 pt.
- Margins 96 px left and right. Content starts at y 160, below the chrome band. Constants in the helper: `MARGIN`, `CONTENT_TOP`, `CONTENT_W`.
- Spacing is in px on the spacing scale (0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96).
- If a Thrive master template exists, build from it with `new_deck(template=...)`. None is set yet. A template needs a "Title Only" layout.

## Chrome: the same top band on every slide

`chrome()` puts the band in the same place on every slide: the logo (the approved artwork as a PNG at 2×, the reversed one on dark grounds) at x 96, y 64, 32 px tall; a hairline divider; a context line saying what the slide is about ("Three ways Thrive adds value"); the section nav, with the current section in Bold; and the page number at the right margin. Main slides are numbered 01, 02…, appendix slides A1, A2…. Pass `sections=()` for a deck without sections. Every slide gets the chrome, the cover included. The check fails a slide without it.

## Typography

**Font: General Sans, from the static font files, at the library's weights.** It's the same typeface as Figma's General Sans Variable. PowerPoint can't draw the Variable file at Regular or Medium (non-bold text comes out Extralight, and asking for a weight by name swaps in Calibri), so decks use the static files, which PowerPoint draws at every weight. Tested on this Mac.

| Library weight | Font name in PowerPoint | Draws | Use |
|---|---|---|---|
| Regular (500) | General Sans Medium | Medium 500 | Body, stat labels, footnotes, nav |
| Bold (620 / 600) | General Sans Semibold | Semibold 600 | Display, headings, stats, eyebrows, the current nav item |

- The weight comes from the font name, never from PowerPoint's Bold button. Bold on top of a face draws a fake heavier weight. `thrive_deck.py` sets this for you, and `save()` refuses Bold.
- No other font or weight: not General Sans Variable, not General Sans Regular (400), not Light, not Bold (700). The font check fails all of them, and Calibri.
- Charts, tables and anything else with text use the same two faces. The font check catches misses.

**Sizes: the Deck scale (proposed).** The library's Desktop scale is web-sized: 16 px body text on a 1920 slide is too small to read in a room, and it pushes slides into dense card grids. Decks use this scale instead. It's labeled (proposed) until the Design Library adds a deck scale; until then, label it (proposed) in hand-offs. The draft Brand Proposals row is in `references/notes/261205-deck-translation.md`.

| Style (`text()` name) | px (size/line) | pt (size/line) | Letter spacing | Weight | Use |
|---|---|---|---|---|---|
| Display (`display`) | 128/132 | 96/99 | −3% | Bold | Cover and chapter promises |
| Heading 1 (`heading1`) | 76/84 | 57/63 | −2% | Bold | A slide's headline claim |
| Heading 2 (`heading2`) | 48/56 | 36/42 | −1.5% | Bold | Headline on a busier slide |
| Heading 3 (`heading3`) | 32/40 | 24/30 | −1% | Bold | Column and step titles |
| Body large (`bodyLarge`) | 30/42 | 22.5/31.5 | −0.5% | Regular | Standfirst under a headline |
| Body (`body`) | 24/34 | 18/25.5 | 0 | Regular | Reading text |
| Body small (`bodySmall`) | 20/28 | 15/21 | 0 | Regular | Step details, captions |
| Stat XL (`statXL`) | 168/160 | 126/120 | −4% | Bold | The one hero number |
| Stat L (`statL`) | 104/104 | 78/78 | −3% | Bold | Supporting hero numbers |
| Stat M (`statM`) | 64/68 | 48/51 | −2% | Bold | Numbers in a row of three or four |
| Stat label (`statLabel`) | 22/30 | 16.5/22.5 | 0 | Regular | What a number means |
| Eyebrow (`eyebrow`) | 16/22 | 12/16.5 | +16%, all caps | Bold | Short labels above a heading |
| Footnote (`footnote`) | 15/22 | 11.25/16.5 | 0 | Regular | Sources, n-sizes, fine print only |
| Nav (`nav`) | 14/20 | 10.5/15 | 0 | Regular (current: Bold) | Chrome only |

**Hierarchy:** reading text is Body (24) or larger. Footnote and Nav are for sources and chrome only, never for content someone has to read to get the point. Headlines are full claims ("Members stay with Thrive"), not topic labels ("Retention results").

## One hero per slide

- Every slide has one hero you can find in a second: a Display or Heading 1 headline, a Stat XL number, the phone, a portrait or one graphic. Everything else steps back (smaller, `text/weak`, `text/weaker`). The check fails a slide with two Display/Heading 1 blocks or two Stat XL numbers.
- **No cards by default.** Group with alignment, hairline rules (1 px, `text/weaker`) and space. Use a filled container only when the fill carries meaning: tiers on a comparison slide, a pending chip, a callout that must stand apart. A slide that's a grid of same-weight cards is a Fix.
- Evidence goes to footnotes at the bottom of the slide, or to the appendix, not into the body copy.

## Ground rhythm

- Grounds rotate between light (white), lavender and navy. Navy is the stage for big moments (the cover, the mechanism, the guarantee, a chapter break), not the default.
- **No more than two dark slides in a row.** Set grounds with `background()` so the check can read them. It fails a run of three.

## Main deck and appendix

- The main deck tells the story: one idea per slide, in order. Tables, full methods, every demo's detail and backup figures go to an appendix after the close.
- Appendix slides are named `appendix*` (for example `appendixStarGaps`), numbered A1, A2… in the chrome, and shown with `sections=()`.
- A main slide that leans on appendix detail says so in its footnote ("Sources: see A3") and links to it with `link(shape, appendixSlide)`.

## Color

- Text: `text/strong` #1F2247, `text/weak` #565A86, `text/weaker` #696D9B, `text/brand` #4754EB, and white on dark grounds.
- Fills: Design Library color variables, entered as their hex values. Look them up with `get_variable_defs`; don't guess a hex.
- Text on any ground passes WCAG AA (4.5:1, or 3:1 for text 24 px and up, or 19 px and up in Bold). Check fills under white text.
- Decks are screen pieces: RGB, no print-safe swaps. If a deck will be printed, flag it.

## Building

- **Live text only, never text as an image.** A slide that's one flat picture can't be edited, searched or read by a screen reader. The check fails a slide with no live text.
- **Every slide has a title.** `blank_slide()` makes a slide with a title placeholder. Put the headline in it with `text(..., title=True)`. The title is what screen readers, the outline and PowerPoint's slide list show. The check fails a slide without one.
- **Speaker notes:** `save(..., use="present")` for a deck someone will present, which needs notes on every slide, in plain language. `use="read"` for a pre-read or leave-behind, where notes are optional.
- **Alt text:** `image(..., alt="…")` describes what the picture shows. `alt=""` only for decoration.
- Every slide and every shape gets a camelCase name. No "TextBox 12".
- Design Library components don't exist in PowerPoint. Rebuild one from its specs (size, color, radius, spacing) and name the component it stands for in the hand-off. Anything new is labeled (proposed).
- Logos: the approved artwork (PHW: [SB] Logos page, section `2740:6475`), exported as PNG at 2× its placed size or more. Never re-traced or low-res. Partner logos need confirmed usage rights; flag any you can't confirm.
- Images and generative graphics: PNG at 2× placed size or more. Generative SVGs from `generative/` are converted to PNG first. Record the script and seed in the shape name and the hand-off.

## Decision log

`decisions.md` sits next to the build script and the deck. It's how the next person (or agent) knows why a slide looks the way it does and what's still open, without reading a thread.

```
# salesDeck_v2 decisions

## 02 · outcomesSlide
- 2026-12-02 · Stats tied to the pillar columns (requester picked V2 over V1).
- 2026-12-03 · Churn label now "less churn across all SNP partners" (feedback item 18).
- PENDING · CSAT n and period (owner: the account lead).
```

- One heading per slide: page number and slide name. Under it, one dated line per change: what changed and who asked for it.
- Open questions are `PENDING` lines with an owner. Copy every PENDING line into the hand-off. A figure, claim or logo that's pending also shows on the slide as a visible pending chip until it's signed off.
- Directions that weren't picked are noted with the reason, so no one rebuilds them.
- A revision copies the log into the new `_v[n]` folder and adds to it. Never delete old lines.

## Checking

- **Self-review:** run `render.sh`, look at every slide PNG, read `inspect_deck.py` (with `--present` for a presented deck), fix, and render again. Same two-round limit as Figma.
- The font check and the deck checks must pass. A fail is always a Fix.
- Check sizes against the Deck scale, spacing against the scale, that the chrome and matching blocks sit at the same positions across slides, one hero per slide, the ground rhythm, and that every PENDING line in the decision log is in the hand-off.

## Delivering

- The exporter copies the .pptx and PowerPoint's PDF into `exports/[project]/[piece]_v[n]/`.
- **The font doesn't travel.** Anyone without the static General Sans files installed sees a substitute font in the .pptx. The PDF is the default for anyone outside the design team. Send the .pptx only to people who have the font, and say so in the manifest. Font embedding in PowerPoint hasn't been tested yet: mark it Can't verify.
- Never hand off slides flattened to images as the deck. If someone needs an image version, it goes alongside the live .pptx, never in place of it.
