# How the UHC pre-read deck translated: V2 → Figma → final 12-05

Reader note · 2026-12-05 · mode: collateral · three sources:

- **V2:** `V2 Dec 7 Preread - SB.pptx` (Sophia's Desktop), 11 slides, 1280 × 720. This is the "design is not good" version.
- **Figma:** the external agent's redesign file, `RrAr2o9eUzZcg5gOfi7XQD` (not ours, read-only). It has the picked main row, rejected variants, a decision log written as captions under each slide, and a foundations board.
- **Final:** `Thrive Mobile — 2026-12-05.pptx` (Downloads), 38 slides (19 main plus appendix A1–A18), 1280 × 720.

The question is what changed at each step and what our deck rules (`collateral-standards/pptx.md`) should take from it.

## The short version

1. **The story was rebuilt, not reskinned.** V2 read like a report: each slide was a stack of cards with a lot of prose. The final reads like a pitch: one idea per slide, one hero per slide (a number, a phone, a person, a seal), and evidence pushed into small footnotes. The deck went from 11 slides to 19, plus an 18-slide appendix that holds the detail the main deck dropped.
2. **The type got about 2× bigger.** The external agent's scale for a 1920 slide is Display 128, H1 76, H2 48, Body 24 and Stat XL 168. Our `pptx.md` uses the library Desktop scale: Display 56, H1 40, body 16. That is web scale, and it was too small for a deck. V2's density came partly from that.
3. **The final deck is pictures, not a deck.** It was written by PptxGenJS (a JavaScript library), and every slide is one flat 1920 × 1080 JPEG. There's no live text, no alt text, no speaker notes (38 empty notes pages), and no slide titles (they're all "Slide 1, 2…"). Nobody can edit a word, search it, or read it with a screen reader. Any fix means going back to the source.
4. **The final isn't a straight export of the Figma file.** It reuses the Figma layouts and copy, but the two differ: the page numbers are shifted by one, slide 13's headline column is narrower and wraps to four lines, and the footnote copy was trimmed. The letter shapes and spacing also differ slightly. So there was a later render step outside Figma, most likely HTML rendered to images. Figma is not the source of truth for the final.
5. **The font is a stand-in.** The Figma file uses Plus Jakarta Sans "as a stand-in for General Sans". The final's type is close but not provably General Sans: it's baked into pixels, so it can't be checked. Our rule (static General Sans Medium/Semibold, checked in PowerPoint's own PDF) would have caught this.

## Slide map (V2 → final)

| V2 | What it was | Final | What it became |
|---|---|---|---|
| 1 | Navy cover, "Connection is care.", long subtitle | 1 | "Connectivity. Navigation. Outcomes." at Display size, UHC phone bleeding off the bottom edge |
| 2 | Exec summary: two problems in cards plus a photo | (cut) | Split across 2 and 4; the photo moved into persona slides |
| 3 | "A plan-owned channel", 3 stat cards plus two bullet lists | 3 | "The wireless benefit that drives outcomes." Three short lines, partner logo rows, phone hero |
| 4 | Three outcomes as three cards under a navy band | 2 | "Three outcomes, framed by alignment": three columns, a big stat under each word, the 3:1 target as one line |
| 5 | "Always on" text plus 4 numbered cards | 4, 5 | 4: phone at the center with stats orbiting it. 5: "5 minutes a week" as a giant typographic hero plus a menu of uses |
| 6 | Star-gap table, 4 demos | A17 (appendix) | The table moved out of the main story |
| 7 | Demo 1 refills: gap cards, 4 steps, QR | 10 | "Refills that stay on track": 2.60 vs. 2.78 set as large type, a 4-step track on one hairline, phone and QR on the right |
| 8 | Demo 2 ED follow-up | A14 | Appendix; the main deck tells it as Loretta's week (9) |
| 9 | Demo 3 mental health | A16 | Appendix |
| 10 | Demo 4 CAHPS | 11 | "Members remember the plan that shows up every day" |
| 11 | "What we'll cover together" | 19 | Good / Better / Best tiers plus the next 30 days |
| (new) | | 6 | "Meet three UHC members": full-height portraits, name and age, one goal each |
| (new) | | 8 | "How Thrive mechanically improves outcomes": 100 dots per stage, 100 → 90 → 79 |
| (new) | | 12, 13 | Retention case (28–40% as Stat XL plus a program ledger) and the 2028 guarantee seal |

## What changed, by layer

**Narrative.** V2 opened with problems. The final opens with a three-word promise, then outcomes, then the product, then people, then proof. Personas (Suzanne, Loretta, Walter) carry the demos, so every mechanism has a person attached to it. Each slide has one headline that is a full claim ("Members stay with Thrive", "If retention and quality don't prove the ROI by 2028, we return your Year 1 PMPM.") instead of a topic label ("Three core D-SNP outcomes").

**Hierarchy.** V2 split each slide's attention across 3–6 cards of the same weight. The final gives each slide one hero, either a Stat XL number, the phone, a ring or seal, or a portrait. Everything else drops to small grey text. Section labels moved into a persistent top nav (Engagement · Quality · Retention · Alignment, with the current section underlined) instead of an eyebrow on each slide.

**Containers.** V2 used rounded cards everywhere. The final almost never uses cards. It groups with hairline rules, column alignment and whitespace. The only filled shapes are pills (the use-case menu, pending chips) and the tier blocks on the Good/Better/Best slide.

**Ground rhythm.** The final rotates navy, lavender ("Inset") and white grounds so that no two dark slides run back to back. The log records fixing a "navy run" on 05–07. Navy is used as a stage for big moments (cover, mechanism, guarantee), not as a default.

**Chrome.** Every slide carries the same top band: logo, a divider, a context line ("Three ways Thrive adds value"), the section nav and the page number. Small type, always in the same position. This is the single biggest reason the final feels like one system.

**Product.** The phone is a real UHC-branded home screen, shown upright and full height, often running off the slide edge. It sits with a QR code labeled "Scan to try it" so the reader can try the demo on their own phone.

**Evidence.** Sources and n-sizes, which V2 put in the body copy, moved to footnotes at about 15 px. This keeps them honest without competing with the headline. Claims that weren't confirmed carry a visible "pending" chip until someone signs them off.

**Accessibility.** The log notes that the tier block fills were deepened so white text passes WCAG AA. That's a good instinct, but it's undone by delivering the slides as images.

## How the external agent worked (worth copying)

The Figma file keeps a **decision log under every slide**, with a dated line for each change and who asked for it. Examples: "picked by Michael 11/29", "Anna 11/30 edits applied (P2, items 13, 16)", "QC flags 13 to 15", "LEGAL REVIEW before Dec 7: confirm logo usage rights". Rejected variants stay on the canvas beside the pick. Anyone can see why a slide looks the way it does and what is still pending, without reading a chat thread. We do something similar with Notion's Feedback Log, but per piece, not per slide or frame.

Open items it flagged that still apply to the final:

- Logo rights for every partner in the logo rows: a legal review was due before Dec 7. Louisiana and Virginia were low-res crops.
- "Trusted by" is in the present tense, but some partners start in 2027.
- Several figures were marked pending (CSAT n and period, the 911 click-through definition, ROI values).

These are content risks in the final, not design ones. They need an owner, not a redesign.

## What our rules should take from this

Sophia approved all seven on 2026-12-06. They're applied in `pptx.md`, `scripts/deck/thrive_deck.py` and `scripts/deck/inspect_deck.py`. The deck-specific ones (1, 3) stay labeled (proposed) until the Design Library adopts them.

1. **Add a Deck type scale (proposed).** The library Desktop scale is too small for a 1920 × 1080 slide. Something close to the external agent's scale, kept to General Sans Medium and Semibold: Display 128/132, H1 76/84, H2 48/56, H3 32/40, Body L 30/42, Body 24/34, Body S 20/28, Footnote 15/22, Eyebrow/Nav 13–16 caps, and stats at 168 / 104 / 64. This would go to the Design Library as a brand proposal, because the library has no deck scale today.
2. **Keep "live text only" and make it a hard fail.** The final shows exactly why: an image-only deck can't be edited, searched or read aloud. Add an inspect check that fails a slide that is just one picture, and a check for empty slide titles and empty notes when the deck is for presenting.
3. **Standard deck chrome (proposed).** Logo, context line, section nav and page number in a fixed top band, built once as a helper in `thrive_deck.py`.
4. **One hero per slide, no default cards.** Add this to the deck hierarchy rules: group with rules and alignment, and use a filled container only when it carries meaning.
5. **Ground rhythm.** No more than two navy slides in a row. Navy is for big moments.
6. **Appendix pattern.** The main deck tells the story. Tables and the full demo detail go to an appendix numbered A1…, with a link from the main slide.
7. **Per-slide decision log.** Keep a `decisions.md` next to `build_[direction].py`: one dated line per change, who asked for it, and what is still pending. Mirror the pending items into the hand-off.

## Brand proposal: Deck type scale (draft row, not yet in Notion)

PENDING (owner: Sophia): add this as a Brand Proposals row once the Notion Client Collateral hub is restored. On 2026-12-06 Notion reported the hub and all four of its databases as archived, so the row lives here until then. Copy the fields as they are.

| Field | Value |
|---|---|
| Proposal | Deck type scale for 1920 × 1080 presentations |
| Area | type |
| Outcome | consistency, production time |
| Status | Draft |
| Reviewer | Sophia |
| Mockup link | (none yet; the test deck from scripts/deck was a scratch build) |
| Mission or vision link | (leave empty unless Sophia names one) |

**Notes:**

- **Why:** the Design Library has Mobile, Desktop and Print scales, but no deck scale. On a 1920 × 1080 slide, the Desktop scale's 16 px body is too small to read in a room. It also pushed the UHC V2 pre-read into dense grids of cards. The final 12-05 redesign roughly doubled every size.
- **Spec:** the Deck scale table in `.claude/skills/collateral-standards/pptx.md`. It has 14 styles, from Display 128/132 down to Nav 14/20, with three stat sizes (168, 104, 64). It uses General Sans only, in two weights: Regular (500, the static "General Sans Medium") and Bold (600, the static "General Sans Semibold"). Reading text is never smaller than Body (24).
- **Evidence:** this note, which covers the V2 → Figma → final comparison, and the external agent's own 1920 scale in Figma `RrAr2o9eUzZcg5gOfi7XQD`.
- **Status:** native .pptx decks use it now, through `thrive_deck.py` `text()`, labeled (proposed). Nothing in Figma uses it.
- **Decision needed:** adopt it as a fourth scale on the Typography page (`467:384`), or keep it deck-only in `pptx.md`.

## Can't verify

- Which font is actually in the final images. It's close to General Sans, and the Figma source uses Plus Jakarta Sans, but you can't tell from pixels.
- What the render step between Figma and the final was. PptxGenJS wrote the .pptx, but the tool that made the JPEGs isn't recorded.
- Whether the partner logos in the final were cleared by legal.
