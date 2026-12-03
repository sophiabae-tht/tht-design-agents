# Visual language: feature cards and spot graphics

Reader note · 2026-12-02 · mode: visual language · 9 references pasted in chat by Sophia (no files, no links). Builds on [261202-blue-light-glass](261202-blue-light-glass.md); principles P1–P8 are from that note.

Hex values and sizes are **estimated** from flat images.

## The references

| # | What it is | Who it's for | Why it's worth keeping |
|---|---|---|---|
| G1 | API product bento grid ("Start Free, Scale as You Grow", "Dedicated Enterprise Support") | Developers, B2B | Graphics are cut-down UI pieces (a slider, bars, request chips) with one saturated logo tile; a hub of avatars around the brand tile |
| G2 | Four feature cards ("Multiservice support", "Keep track of your rating") | B2B | Very pale cards with dot texture; one bar picked out with a "You" tag; app icons on an arc around one pill |
| G3 | Accounting product cards | Small business | Simple objects (papers, binders, a database) as single-hue volumes, cobalt fading to pale |
| G4 | SaaS feature grid ("Smart Automation", "Seamless Integrations") | B2B | Concentric rings around a solid center, a shield with orbiting icons, one central tile linking four services |
| G5 | Fintech landing pages, tilted collage | Consumers, B2B | Pale periwinkle pages with soft flowing lines; big numbers on gradient tiles |
| G6 | Jet.ai social and story set | B2B | A mix of chat bubbles, charts, a dot sphere, and a big "250+" on a solid blue card |
| G7 | Coordinal identity and pitch deck | Research and B2B buyers | Isometric glass stacks and cubes, a particle wave, stat cards (icon, big number, label), soft lavender light |
| G8 | Travel booking service cards | Business travel | Transport objects in flat 3D, one cobalt-to-pale gradient each, cropped by the card edge |
| G9 | Pitch deck overview (Pricing, Market, Financials) | Investors | Pale slides, big numbers in circles, one saturated circle among pale ones |

## Trait read

- **Color and light.** The same single blue family as the first set: cobalt or periwinkle for the focal element, everything else frosted, pale or white. Light still comes from one corner of each card.
- **Shape language.** Rounded rectangles (tiles, chips, cards), circles and concentric rings, and thin connector lines with small dots at the joins.
- **Illustration.** Three families:
  1. **Product fragments** (G1, G2, G4, G6): cut-down UI pieces such as chips, toggles, bars, tooltips and chat bubbles, never full screenshots.
  2. **Single-hue volumes** (G3, G8): simple objects shaded from saturated to pale, no outlines.
  3. **Glass stacks** (G7): isometric translucent layers.
- **Texture and depth.** Faint dot or line grids inside the graphic area (G1, G2). Objects fade into the background at their base instead of casting shadows (the bars in G1, G2, G4 and G6; the objects in G3 and G8).
- **Layout.** Bento cards: the graphic takes roughly the top 55–60%, then a headline and two lines of body below, one idea per card (G1–G4, G8).
- **Typography.** Dark navy or near-black headlines, medium weight; gray body text; tiny labels inside chips and tooltips.
- **Mood.** Clear, competent, light. It must never become generic SaaS.

## Across the set

**What most of them share**
1. One saturated focal element per graphic, with everything else pale (G1, G2, G4, G6, G9). This confirms P7.
2. Hub and spoke: a central tile or circle with thin lines to satellites (G1 support, G2 services, G4 integrations, G4 automation rings).
3. Objects fade to white at their base (G1, G2, G3, G4, G6, G8).
4. Bento card structure: graphic on top, two short lines of text below (G1–G4, G8).

**Where they disagree**

| Tension | Fits Thrive better | Why |
|---|---|---|
| Generic SaaS fragments (revenue charts, API chips) vs objects people recognize (G3, G8) | For members, objects and Thrive's own UI; for B2B, product fragments | Members don't read dashboards; a phone, a pill bottle or a check-in card means more to them |
| Third-party logos as satellites (G2, G4) vs neutral icons | Library line icons for parts of care | Logos date quickly and need permission; care icons explain Thrive's role |
| Flat volumes (G3, G8) vs glass stacks (G7) | Both, by job: volumes for single objects, glass stack for "how it works" layers | Periwinkle Hour already proposes the isometric glass stack for explainers |

## Draft principles

| # | Principle | Thrive coverage |
|---|---|---|
| G-P1 | **Illustrate with Thrive's own pieces, simplified.** Crop real library components (`widget`, `cardCheckIn`, chat messages, `buttonIcon`, voice ball) into simplified fragments, so graphics show what Thrive actually does. | Library components exist; the simplified illustration versions are (proposed) |
| G-P2 | **The hub is the diagram.** For "how Thrive connects care", put the member circle in the center with care satellites joined by thin lines. | Periwinkle Hour member hub (proposed). G1, G2 and G4 show the same pattern is common and readable |
| G-P3 | **Fade objects into the page instead of shadowing them,** so graphics float and stay calm. | New (proposed). Pairs with P2 |
| G-P4 | **One idea per card: graphic on top, a headline and at most two short lines below,** so a set of benefits scans in seconds. | Library card radii (16, 24) and spacing scale. A collateral "what you get" bento block would be (proposed) |
| G-P5 | **Objects are single-hue volumes,** saturated to pale with no outlines, so a whole set stays one family. | New (proposed). In print, build from the print-safe ramp and fade to white, not to transparent |
| G-P6 | **Big numbers sit in a quiet frame** (a stat card or a circle), with an icon and a one-line label. | Display XL hero numbers (proposed). Fits B2B decks; members only with a real, sourced stat |

## Who each principle suits

- **Members:** G-P1 (with TCL and Samsung devices only), G-P2, G-P3, G-P4, and G-P5 for everyday objects (phone, pill bottle, calendar, car for rides). These suit the "what you get" list and "how to enroll" steps planned as shared collateral blocks.
- **B2B:** everything, plus tilted mockup collages (G5, G6), dashboard and chart fragments, deck stat cards (G7, G9) and particle waves (G7).

## Don't take

- Third-party app logos (Slack, Notion, Google, GitHub) and other brands' marks.
- Generic SaaS content as decoration ("+24% Revenue", "/tweet/create") on member pieces.
- Light gray text inside small chips and tooltips on pale backgrounds. Check 4.5:1; much of it fails.
- Stock-photo avatars (G1) and posed stock people (G6, G7). Use real, approved photography or none.
- Tilted, perspective mockup collages for members: hard to read, and devices shown must be current TCL or Samsung.

## Print warning

Objects that fade to transparent (G3, G8) depend on a clean white page behind them. On print, fade to paper white using the print-safe ramp (#3B458F → #7682BC → #B4BBDF → #D6DDF0), never to a tint or a photo.

## Try next

1. **designer (explore): a "what you get" bento set** for a member flyer, with four cards (for example free phone, unlimited talk and text, Thrive Guide, care reminders). Use G-P1 to G-P5 and real Thrive components. Check it against the client's rules and required language. Label it (proposed).
2. **designer (system): a spot-illustration system proposal.** Cover which components can be simplified, how simple they get, one focal color, fade instead of shadow, and the icon set for care satellites. Write it up as a Brand Proposals row.
3. **designer (explore): a `dotWave` generative script,** after G7's particle wave. It belongs with the sunflower dots family.

**Overall:** this set agrees with the first one (one blue family, frost, one saturated focal point, soft fades). It adds the two things the first set lacked: **product-as-illustration** and **hub-and-spoke diagrams**. Both map directly onto Thrive's member hub, and they're the strongest case so far for maturing Periwinkle Hour's hub into an approved pattern.
