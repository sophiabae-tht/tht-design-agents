# Visual language: the Inspos board, as build recipes

Reader note · 2026-12-04 · mode: visual language · 36 references on the **Inspos** page of the [SB] file (`6VodVZKdmJr5Q8kmJ7RKeO`, page `2898:41260`). Sophia wrote a "what works" note under each one (`whatWorks/*` text frames). This note doesn't repeat those notes. It turns them into **recipes the designer can build in Figma**, says which audience each suits and how it prints, and translates the parts we can't copy as they are.

Colors and sizes are **estimated** from flat images. Token names are from the Design Library. Anything new is (proposed).

## The references

Numbers match Sophia's notes. Look at any of them with `get_screenshot` on the node ID (they're in [SB], so reading is free).

| # | Reference | Image node | Sophia's note |
|---|---|---|---|
| 1 | YUNXI "0.3 Problem" slide | `2898:41268` | `2900:96` |
| 2 | "balance / finance" web page | `2898:41261` | `2900:99` |
| 3 | Epomint site | `2898:41262` | `2900:102` |
| 4 | "Break" case study | `2898:41263` | `2900:105` |
| 5 | "Ascent" pitch deck | `2898:41264` | `2900:108` |
| 6 | Funnel infographic template | `2898:41265` | `2900:111` |
| 7 | Medical Center Profile | `2898:41266` | `2900:114` |
| 8 | DigiCorp KPI slides | `2898:41267` | `2900:117` |
| 9 | Korean IR deck | `2898:41269` | `2900:120` |
| 10 | VERNet annual report | `2898:41270` | `2900:123` |
| 11 | EnergyMining trifold | `2898:41274` | `2900:126` |
| 12 | Phone trifold mockups | `2898:41275` | `2900:129` |
| 13 | ORBIT trifold | `2898:41271` | `2900:132` |
| 14 | "Here We Go" marathon trifold | `2898:41272` | `2900:135` |
| 15 | Corporate brochure trifold | `2898:41273` | `2900:138` |
| 16 | Amusevity accounting cards | `2904:41280` | `2905:96` |
| 17 | Glass icons on gradient columns | `2904:41278` | `2905:99` |
| 18 | Bento cards, AI workflow | `2904:41282` | `2905:102` |
| 19 | OneTwoTrip B2B | `2904:41296` | `2905:105` |
| 20 | Calm Health slide | `2904:41284` | `2905:108` |
| 21 | Gradient cover sets (stock) | `2904:41288`, `2904:41289` | `2905:111` |
| 22 | UTM 60 Years identity | `2904:41297` | `2905:114` |
| 23 | Slay finance landing | `2904:41286` | `2905:117` |
| 24 | HITRRA brand overview | `2904:41276` | `2905:120` |
| 25 | Glassmorphism icon set | `2904:41285` | `2905:123` |
| 26 | EMM Water stories | `2904:41293` | `2905:126` |
| 27 | Jet AI social and app | `2904:41291` | `2905:129` |
| 28 | Toss posters, light and dark | `2904:41290` | `2905:132` |
| 29 | GXNEXT social flyer | `2904:41298` | `2905:135` |
| 30 | Coordinal identity and deck | `2904:41295` | `2905:138` |
| 31 | Annual Business Summit flyer | `2904:41292` | `2905:141` |
| 32 | Duomo social feed | `2904:41277` | `2905:144` |
| 33 | "Welcome To 2026" post | `2904:41294` | `2905:147` |
| 34 | Taski product post | `2904:41279` | `2905:150` |
| 35 | Icecubes palette and gradients | `2904:41287` | `2905:153` |
| 36 | Verde Vista identity and deck | `2904:41283` | `2905:156` |

## The board in one paragraph

Nearly every piece lives in **one blue family plus neutrals**, mostly light: pale blue or white ground, white rounded cards, lots of air. Depth comes from **light, not lines**: radial glows, soft gradients, frosted layers and semi-transparent volumes of a single hue. The shape vocabulary is **circles, arcs, rings and pills**, repeated at different scales. Each composition has **one hero** (a dome, a ring, a numeral, a glass object, a stat) and everything else steps back, often by going grey. Type is big and confident, with emphasis made by **weight or tone inside the headline** instead of extra colors. Dark navy is used as a **stage** for drama or a chapter change, not as the default.

Two kinds of reference are on the board. Take the **finish** from 1–10 and 16–36, and only the **structure** from the template trifolds 11–15 (how panels contrast, how content crosses folds, how photos are cropped). Their stock photos, Montserrat type and box-heavy panels are what we're moving away from.

## Print: where the hero comes from

The print-safe ramp is pale except for its darkest step. The 2026-12-04 test run on the Thrive Louisiana flyer showed what happens when a piece uses only the light tints: everything reads grey-lavender and nothing is the hero.

- **The hero in print is print-safe brandDark #3B458F,** used as a solid area: a dome, a panel, a center circle, a band. White text on it is 8.7:1, so it can carry the CTA, the phone number and body copy at 12 pt and up.
- **#7682BC, #B4BBDF and #D6DDF0 are support tints:** back arcs, rings, washes, steps that aren't active. Dark text on #B4BBDF is fine; white text on #7682BC isn't (about 3.7:1 even for large type).
- **Every recipe has a dark version** (see "Dark versions" under each recipe that has one). For a member piece, one dark zone per piece is allowed. Pick light or dark per direction on purpose, and say which.
- Write print swatches as `print/<name> <hex>` (the Print-Safe page's "brandStrong" is #7682BC, not the library's #4754EB).

## Recipes

Each recipe has the references it comes from, how to build it in Figma, who it suits, and how it prints. Concepts name recipes by ID (R1–R18) next to the principle IDs from earlier notes (P1–P8, G-P1–G-P6, Q-P1–Q-P4).

### Composition

**R1 · Arc stage.** One giant circle cropped by the frame edge works as a stage, and the content sits on it or above it. (1, 2, 21, 26, 31)
- Build: an ellipse 120–160% of the frame width, centered, its top edge at 40–55% of the frame height. Linear gradient from top to bottom, `illo/brandMid` → `illo/brandWeaker` (light falls from above), or a radial glow from the center. For 2's stacked spheres, put a second, smaller arc behind in a lighter step. Nothing else on the page uses a stroke.
- Text on the dome: white text on `illo/brandMid` (#6773EE) is about 4.0:1, so only large text (Print Heading 2 and up) may sit on it. Body copy goes above the dome on the light ground, or on a `background/inverse` area.
- Dark version: the front dome is solid `print/brandDark #3B458F` (or `background/inverse` on screen), the back arc #7682BC peeking 40+ above it, and the CTA, phone number and QR (on its plain white square) sit on the dome in white. This gives the piece its hero; the light version needs a saturated element elsewhere.
- Dark version with dense copy: the dome holds only the CTA, phone number and QR. Steps, benefits and the footnote stay on the paper above it (or below it, on a light band), so the dome never gets crowded. If the dome's content needs more than about a third of its visible height, move something back onto paper.
- The arc sets the page: the copy above it should use the space the arc leaves (for example the headline set larger and lower, closer to the horizon), not sit in the same block every direction uses.
- Suits: members (calm, one shape) and B2B. Print: good. Build the gradient from the print-safe ramp (#3B458F → #7682BC → #B4BBDF → #D6DDF0) and add grain (P8).

**R2 · Rings and lens.** Thin concentric or overlapping circle outlines frame one glowing orb, the focal point. (10, 20, 28, 29, 22)
- Build: 4–7 ellipses, no fill, stroke 1 px white or `illo/brandMid` at 25–50% opacity, radii stepping evenly (for example 96, 160, 240, 320, 400). A center orb: an ellipse with a radial gradient, white at 90% to transparent, plus `LAYER_BLUR` 24–40 on a copy behind for the glow. Optional sparkle dots, 4–8 px white, only where lines cross (20). For 28's crosshair: two 1 px lines through the center.
- Dark version (28, right): rings in white at 20–40% on a `print/brandDark #3B458F` field, with a white orb. In a member piece, keep the dark field to one zone and the copy on paper.
- Suits: social, campaign heroes and covers (strong); member flyers as the one graphic if the text sits clear of it. Print: strokes at least 0.5 pt (2 px on a 300 dpi frame). Use `generative/ringField.mjs` (seeded rings with sparkle dots, written in the 2026-12-04 test run).

**R3 · One hero, everything else steps back.** Emphasis by omission: one item in saturated brand blue, every peer in grey or pale tint. (8, 6, 5, 23)
- Build: decide the one thing first (the benefit that matters, the active step, the CTA). It gets `fill/brandStrong`. Its peers get `illo/brandWeaker` or a neutral fill, and `text/weak`.
- In print, the hero gets `print/brandDark #3B458F` and its peers `print/brandWeak #D6DDF0` or `print/brandMid #B4BBDF`, with peer text in `print/displayText #1A2256` (about 15:1 on white). `text/weak` has no print-safe swatch, so don't use it on print; let the fills do the stepping back, not grey text.
- Suits: everyone. This is P7 made concrete. Print: good.

**R4 · Background does the sectioning.** Gradients fade between sections instead of rules or boxes. A hard cut to navy marks a chapter change. (3, 24, 5, 13, 15)
- Build: one tall gradient (white → `gradientBG` → white, or saturated → white) behind several sections, with no dividers. For a chapter change, a full-width `background/inverse` block with a straight edge.
- Trifolds: light outer panels and one dark panel as the stage, usually the contact or CTA panel (13, 15).
- Suits: members (light version; a dark panel only if all its text is 12 pt and up, at 4.5:1) and B2B. Print: a dark navy panel is safe. Long soft gradients need grain and the print-safe ramp.

**R5 · Panel chrome.** Every panel or slide shares the same frame: a small label (pill or tab) at the top, the headline in the same place, the logo or page number in the footer. (9, 24, 35, 5, 30)
- Build: make the chrome once as a local component in the work file (label, headline slot, footer), then use it on every panel. Labels use the UPPERCASE style in a pill (`illo/brandWeaker` fill, `text/brand`), or 24's tab with the small offset square (proposed).
- Suits: trifolds, multi-page pieces, decks, social series. It's what makes a set read as one system. Print: good. On member print UPPERCASE is 6 pt, below the 12 pt floor: there, labels use Heading 4 in sentence case, and you flag it.

**R6 · Across the fold.** One diagonal or curved gradient band starts on the cover and wraps onto the next panel, so the piece reads both closed and open. (12, 13)
- Build: draw the band on the full flat spread (all panels), not per panel, and check where it lands on the closed cover. Panel widths come from the v4 templates (the inside flap is narrower). Keep text off the fold lines by at least the safe margin.
- Suits: member and B2B trifolds and bifolds. Print: good. Check that the band doesn't put a hard color edge exactly on a fold, because the fold will crack it.

### Light and material

**R7 · Glass over solid.** A frosted pale shape overlaps one saturated shape, and the overlap blurs. (25, 17, 30, 33, 32) Same as P3.
- Build: back shape `fill/brandStrong` (or a gradient within the blue family). Front shape: white fill at 35–55% opacity, `BACKGROUND_BLUR` 20–40, 1 px inside stroke in white at 60%. Optional grain: Figma's Noise effect if the file has it, or a grain texture from `generative/`. Icon glyphs go on the front layer in `text/brand` or white.
- Suits: B2B and social (strong); members only for icons and spot illustrations, at 3:1 or better for the glyph. Print: blur effects rasterize on export, so the exporter must render at 300 dpi; proof it. Never put body text on glass in print.

**R8 · Single-hue volumes.** Objects built from 3–5 overlapping flat shapes of one blue at different opacities, so the overlaps make the depth. No outlines, no shadows. (16, 19, 34) Extends G-P5.
- Build: a simple silhouette (pages, folder, phone, pill bottle, calendar), duplicated and offset 8–16 px. Fills at 100 / 70 / 45 / 25% of `illo/brandMid`, or a top-to-bottom gradient from saturated to pale. For 19's energy, let the hero object crop at its card edge or break out of it.
- Suits: members (best fit on the board: readable, calm, flat) and B2B. Print: excellent. Swap the opacities for the four print-safe tints, so nothing depends on transparency.

**R9 · Glow behind, not shadow under.** A soft radial glow of brand color behind an object or a card lifts it off the page. (18, 29, 36, 23)
- Build: an ellipse in `illo/brandMid` at 30–50% with `LAYER_BLUR` 80–160, placed behind the object, larger than it. No drop shadows on cards; use a white card on a pale ground, with at most one very soft shadow at 4–8% opacity.
- Suits: everyone. Print: it rasterizes; export at 300 dpi and add grain against banding.

**R10 · Atmosphere gradient.** A soft mesh of lavender and sky, never a hard two-stop ramp. (35, 33, 32, 34, 27)
- Build: `gradientBG` (weak, Default, strong; strong is the member ceiling). To go further, stack 2–3 blurred ellipses (`illo/brandWeak`, `illo/brandWeaker`, a sky step (proposed)) under a white wash, rather than a single linear gradient. 35 is the reference for how a gradient should *feel*.
- Suits: members (weak or Default) and B2B (fuller). Print: the hardest item on the board. Use the print-safe ramp, grain, and a proof.

### Type

**R11 · Two-tone headline.** One headline, two tones or two weights: a dark line and a muted line (8, 27), or one emphasized word (5, 7). (8, 27, 5, 7, 4)
- Build: `text/strong` for the first line, `text/weak` (#565A86, 6.6:1 on white) or `text/weaker` (#696D9B, 4.9:1) for the second. Or a weight mix in one line: Bold (620) for the key word, Regular (500) for the rest. Both are library styles, so this is system-safe.
- In print, use the print-safe swatches instead: `print/displayText #1A2256` for the first line and `print/brandDark #3B458F` for the second (about 15:1 and 8.7:1 on white). `text/weak` and `text/weaker` have no print-safe swatch, so don't use them on print.
- A gradient-filled key word (4, 29, 33) is (proposed), digital only, Display or Heading 1 size, with contrast checked at the lightest stop.
- Suits: everyone. It replaces adding a second accent color.

**R12 · Hero numeral or stat.** One big number with lots of air and one supporting visual (an arc gauge, a circle, a rising bar). (8, 10, 23, 27, 36, 33, 22) Extends G-P6.
- Build: the number in Display, Regular (500) for an airy feel or Bold for punch, with a one-line label in Small below or beside it. One support visual only: a thin 270° arc behind the number (27), a solid circle (10), or a grey-except-one bar row (8). At least 48 of space all round.
- Members: only a real, sourced number from approved copy (for example "$0" if the copy says so). B2B: stats with a source.
- Print: good.

### Graphics and diagrams

**R13 · Bento benefit cards.** White rounded cards with equal padding, the illustration on top, the title and at most two lines bottom-aligned. (18, 16, 19, 30) Same as G-P4.
- Build: library card radius (16 or 24), padding 24 or 32, one card height per row, illustrations built with R8 or R9. Titles in Heading 3 or 4 Bold, descriptions in Small Regular. One card may be the hero (wider, saturated) per R3.
- Suits: members (the "what you get" block) and B2B. Print: good.

**R14 · Shapes as data and steps.** Steps and numbers drawn as shapes, not charts: a pill track for steps (5), numbered circles on a line (11), a cycle of arcs (11), a tapering band, bubbles sized by value (5). (5, 11, 9, 6)
- Build: for member "how to enroll" or "how it works", numbered circles (40–56 px) on a 2 px track, one active in `fill/brandStrong` and the rest `illo/brandWeaker`, each with a one-line label. Bubbles and funnels are for B2B.
- Print: good.

**R15 · Hub and orbit.** The member or the CTA in the center, with things in orbit or joined by thin spokes. (3, 18, 29, 20) Same as G-P2.
- Build: the center is the CTA, a phone (TCL or Samsung frame) or the member circle. 5–8 satellites (library icons in `iconContainer`) on an invisible circle, evenly spaced, optionally with 1 px spokes at 30%. 3 puts the icons around the CTA, so the button becomes the center of gravity.
- If the hub crops at the frame edge, crop it decisively (at least a third of the ring off the page) and keep every satellite either fully in or fully out. A half-cut icon at the edge reads as a mistake.
- When the center is the CTA, the QR sits right beside the center circle, never inside it, on its plain white square next to the "scan" line, not in another column.
- Suits: members ("everything in one place") and B2B. Print: spokes at least 0.5 pt.

**R16 · Fanned stack.** One card with two tilted copies fanned behind it means "many" in one object. (34, 30)
- Build: a library card (for example `cardCheckIn`) in front, flat. Two copies behind at 4–8° rotation, offset 16–24 px, in two steps of the blue family (34's teal is off-palette). Only the front card's text needs to be readable.
- Suits: members (reminders, appointments, check-ins) and social. Print: good.

**R17 · Curved photo crops, washed into the palette.** Photos cropped into a pill, an arch, or a panel with one curved edge, and lightly tinted so they sit in the palette. (9, 13, 15, 7, 14, 10, 32)
- Build: put the image in a frame with `clipsContent`, shaped as an arch, a pill or a one-curved-edge vector. Add a brand overlay: a `fill/brandStrong` or `background/inverse` layer at 10–25% in Color or Multiply blend. Keep skin tones natural; don't go to 14's full navy duotone on member faces.
- Approved Thrive or client photography only, never stock people. With no approved photo, skip the photo and use R8 or R15 instead.
- Print: images at 300 dpi or better.

**R18 · Motif as layout.** A brand shape scaled up until it becomes the background structure, cropped by the frame edges. (36, 22, 21, 26)
- Build: Thrive's own motifs only: the member hub rings, the sunflower dot field (`generative/sunflowerField.mjs`), a voice-ball orb. Scale them 2–4× the frame and crop them. Never another brand's mark.
- Suits: covers, social, B2B. (proposed). Print: good if built from print-safe tints.

## Quick pick by format

Pick **one signature recipe** (the thing people will remember) and at most two supporting ones. More than three recipes on one piece is a kitchen sink.

| Format | Signature options | Supporting |
|---|---|---|
| Member trifold or bifold | R6 across the fold, R4 light outer panels with one dark stage panel | R5 chrome, R13 bento, R14 steps, R17 crops |
| Member flyer or rack card | R1 arc stage, R2 rings, R15 hub | R11 headline, R8 volumes, R3 one hero |
| Member postcard or mailer | R1 arc stage, R12 hero numeral (real copy only) | R11, R3 |
| Social post or series | R2 rings (with a light and a dark version, as in 28), R7 glass, R12 numeral, R16 stack | R10, R5 for the series |
| Email header or banner | R1, R2, R10 | R11 |
| B2B one-pager or deck | R12 stat, R18 motif as layout, R4 navy chapters | R3, R14, R5, R7 |

## What we can't copy as is

| Seen on the board | Why not | Do this instead |
|---|---|---|
| Monospace, wide-tracked headings (10, 22, 3's labels) | General Sans Variable only | UPPERCASE style for labels; on member print, Heading 4 in sentence case (12 pt floor), flagged |
| Light or thin weights on big type (20, 26, 36, 2) | Library weights are 500, 600 and 620 only | Regular (500) at Display or Heading 1. The airy feel comes from space and size, not weight |
| Condensed, stacked headlines (14) | Not in the library | Bold heading, 1–3 words per line, tight but on-style leading |
| Gradient-filled words (4, 29, 33) | Text color tokens | Digital only, Display or Heading 1, (proposed), contrast checked at the lightest stop |
| Orange accent (4), teal and aqua (2, 7, 17, 34), pink grading (13), silver (21, 26) | Off-palette, or reads clinical | The one saturated moment is `fill/brandStrong`. Mint only for good news. Metallic shapes are rebuilt in the periwinkle ramp |
| White small text on mid blue (20, 28 light, 17's captions) | Fails 4.5:1 | Small white text only on `background/inverse` or `fill/brandStrong`. `illo/brandMid` takes large text only |
| Hairline lines and grids (10, 20, 22) | Disappear in print | At least 0.5 pt in print; 1 px at 30%+ opacity on screen |
| Tilted screen collages and angled mockups (23, 12) | Hard for members to read; devices must be current | Flat, front-on TCL or Samsung frames. Tilted collages for B2B only. An angled mockup is a presentation of the piece, never the deliverable |
| Stock people, VR headset, skyscrapers (13, 15, 7, 11) | Approved photography only | Approved photos with R17, or no photo |
| Third-party logos (18) | Other brands' marks | Library icons |
| Template lorem and boxed panels (11–15) | Not the finish we want | Take their structure only (see the paragraph at the top) |

## The board check

Before hand-off, put each new frame next to the 2–3 references its concept cites, all at about 400 px wide, and ask:

1. **One hero in one second.** Can you name the focal point at a glance? In print, is it a solid #3B458F area, not a pale tint?
2. **One blue family.** Blues plus neutrals, and one saturated moment. Nothing borrowed from another palette.
3. **Light, not lines.** Depth comes from glows, gradients, opacity and frost, not borders, boxes and drop shadows.
4. **Air.** At least a third of the frame is calm space, and text sits on the calm side (P5).
5. **Finish.** Gradients are smooth, glows soft, rings evenly spaced, radii and padding the same everywhere.
6. **Belongs on the board.** It sits more comfortably next to 4, 18, 20 or 28 than next to 11 or 15. If it reads like a template (boxes, a stock photo, five things competing), rework it.
7. **The signature shapes the page.** Cover the signature graphic with your hand: if what's left is the same as another direction's page, the recipe is decoration. Rework it so the headline, grid and zones answer to it.

## Audience fit

- **Members:** R1, R3, R4 (light version), R5, R6, R8, R11, R12 (real copy only), R13, R14, R15, R16, R17. R2 and R9 as the one graphic. R7 for icons only. R10 at `gradientBG` strong or lighter.
- **B2B:** everything, including dark navy stages, full glass, motif-as-layout, data shapes and tilted collages.

## Try next

1. **designer (explore): `ringField` generative script** for R2: seeded concentric and overlapping rings, with sparkle dots at the crossings, brand tokens in, SVG out.
2. **designer (explore): one member flyer in three signatures**, R1 arc stage vs R2 rings vs R15 hub, all on the same copy, to see which reads best at arm's length.
3. **designer (system): a panel chrome component (R5) and an R8 volume-icon set** for the shared collateral blocks, written up as Brand Proposals rows.

**Overall:** this board agrees with the earlier notes (one blue family, soft light, circles, frost, one focal point) and adds what they lacked: **composition moves** (the arc stage, background sectioning, across-the-fold bands, panel chrome), **type emphasis without color** (two-tone headlines, hero numerals) and **print-friendly depth** (single-hue volumes). R8 and R1 are the most useful new tools for member print.
