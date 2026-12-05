# PowerPoint decks (.pptx)

Rules for decks built as native .pptx files and checked in Microsoft PowerPoint. They sit beside the Figma rules in `SKILL.md`, not on top of them:

- **Same for both:** accessibility, plain language, client rules and required language, "(TTY: 711)", devices, the naming rule, never overwriting a version, the definition of done.
- **Different for decks:** where the file lives, how it's built and checked, and type weights and sizes. Where this file and the Figma rules disagree, this file wins for decks and `SKILL.md` wins for everything built in Figma.

## Where decks live

- **Work files:** `decks/[project]/[typeOfWork]_v[n]/[direction].pptx` in this repo (git-ignored). `[project]` is the Linear ticket ID, or a short camelCase name when there's no ticket. Example: `decks/DES-123/salesDeck_v1/system.pptx`.
- **Build scripts:** each deck is built by a script saved next to it, `build_[direction].py`, so the next version can start from it.
- **Revisions** go in a new folder, `_v[n+1]` (or `_v[N][a/b]` by the naming rule), from a copy of the last build script. Never overwrite. `save()` refuses to overwrite an existing file.
- **Source decks:** a local path given as `deck=<path>`. A deck that lives on SharePoint, OneDrive or Teams is downloaded by Sophia into `decks/[project]/source/`. Agents read source decks and never edit them in place.
- **Nothing is uploaded.** Agents never put a deck on SharePoint, OneDrive, Teams, email or Slack. Sophia does that.

## Tools

Run `scripts/deck/setup.sh` once on a new Mac. It builds `.venv-deck/`.

| Tool | Use |
|---|---|
| `scripts/deck/thrive_deck.py` | The build helper: `new_deck`, `blank_slide`, `text`, `rect`, `image`, `save`. It only allows library text styles and colors, camelCase names, and the two General Sans faces. Run build scripts with `.venv-deck/bin/python`. |
| `scripts/deck/render.sh <deck.pptx> [out-dir]` | Opens the deck in PowerPoint, saves PowerPoint's own PDF, renders one 1920 px PNG per slide (`[name]_png/slide-NN.png`), then runs the font check. This is the screenshot for decks: judge what PowerPoint draws, not what the script meant. Renders one deck at a time. |
| `scripts/deck/inspect_deck.py <deck.pptx>` | The deck's structure: slides, shape names, positions and sizes in px, and every text run's font, size, weight and color. The deck version of `get_metadata`. Read-only, works on any deck. |
| `scripts/deck/fontcheck.py <deck.pdf>` | Lists the fonts PowerPoint drew per slide. Fails on any font that isn't General Sans Medium or Semibold, and on any page that isn't 1920 × 1080. |

## Format

- 1920 × 1080 px, 16:9 (20 × 11.25 in). 1 px = 0.75 pt.
- Spacing is in px on the spacing scale (0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96).
- If a Thrive master template exists, build from it with `new_deck(template=...)`. None is set yet.

## Typography

**Font: General Sans, from the static font files, at the library's weights.** It's the same typeface as Figma's General Sans Variable. PowerPoint can't draw the Variable file at Regular or Medium (non-bold text comes out Extralight, and asking for a weight by name swaps in Calibri), so decks use the static files, which PowerPoint draws at every weight. Tested on this Mac.

| Library weight | Font name in PowerPoint | Draws | Use |
|---|---|---|---|
| Regular (500) | General Sans Medium | Medium 500 | Reading text, subheads, UPPERCASE Regular |
| Bold (620 / 600) | General Sans Semibold | Semibold 600 | Display, headings, UPPERCASE Bold, short emphasis |

- The weight comes from the font name, never from PowerPoint's Bold button. Bold on top of a face draws a fake heavier weight. `thrive_deck.py` sets this for you, and `save()` refuses Bold.
- No other font or weight: not General Sans Variable, not General Sans Regular (400), not Light, not Bold (700). The font check fails all of them, and Calibri.
- Charts, tables and anything else with text use the same two faces. The font check catches misses.

**Sizes:** the Desktop scale, the same text styles as Figma.

| Style | px (size/line) | pt (size/line) | Letter spacing |
|---|---|---|---|
| Display | 56/64 | 42/48 | −1 px |
| Heading 1 | 40/48 | 30/36 | −0.5 px |
| Heading 2 | 32/40 | 24/30 | 0 |
| Heading 3 | 24/32 | 18/24 | 0 |
| Heading 4 | 20/28 | 15/21 | 0 |
| Small | 16/24 | 12/18 | 0 |
| Tiny | 14/20 | 10.5/15 | 0 |
| UPPERCASE | 11/14 | 8.25/10.5 | +0.3 px |

**Hierarchy:** as in `SKILL.md`. One Display or Heading 1 per slide, headings step down without skipping levels, Bold is for headings and short emphasis, never paragraphs.

## Color

- Text: `text/strong` #1F2247, `text/weak` #565A86, `text/weaker` #696D9B, `text/brand` #4754EB.
- Fills: Design Library color variables, entered as their hex values. Look them up with `get_variable_defs`; don't guess a hex.
- Decks are screen pieces: RGB, no print-safe swaps. If a deck will be printed, flag it.

## Building

- Live text only, never text as an image. Every slide and every shape gets a camelCase name. No "TextBox 12".
- Design Library components don't exist in PowerPoint. Rebuild one from its specs (size, color, radius, spacing) and name the component it stands for in the hand-off. Anything new is labeled (proposed).
- Logos: the approved artwork (PHW: [SB] Logos page, section `2740:6475`), exported as PNG at 2× its placed size or more. Never re-traced or low-res.
- Images and generative graphics: PNG at 2× placed size or more. Generative SVGs from `generative/` are converted to PNG first. Record the script and seed in the shape name and the hand-off.
- Speaker notes are fine, in plain language.

## Checking

- **Self-review:** run `render.sh`, look at every slide PNG, read `inspect_deck.py`, fix, and render again. Same two-round limit as Figma.
- The font check must pass. A fail is always a Fix.
- Check sizes against the table, spacing against the scale, and that matching blocks sit at the same positions across slides.

## Delivering

- The exporter copies the .pptx and PowerPoint's PDF into `exports/[project]/[piece]_v[n]/`.
- **The font doesn't travel.** Anyone without the static General Sans files installed sees a substitute font in the .pptx. The PDF is the default for anyone outside the design team. Send the .pptx only to people who have the font, and say so in the manifest. Font embedding in PowerPoint hasn't been tested yet: mark it Can't verify.
