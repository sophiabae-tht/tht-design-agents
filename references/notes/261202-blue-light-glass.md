# Visual language: blue light and glass

Reader note · 2026-12-02 · mode: visual language · 14 references pasted in chat by Sophia (no files in the inbox, no links). More references to come.

Hex values are **estimated** from flat images.

## The references

| # | What it is | Who it's for | Why it's worth keeping |
|---|---|---|---|
| 1 | "Thank You! Follow for more" social post (Vasil Enev) | Designers on social | Pale gray top dissolving into a periwinkle-to-sky gradient; big bold headline with one violet accent word |
| 2 | EMM water brand, three stories | Consumers | Big concentric arcs and a grid of spheres; quiet, cool, almost no color |
| 3 | OpenAI × The Guardian partnership card | Press and B2B | A soft, out-of-focus blue field with two white wordmarks; calm and credible |
| 4 | Glass icon set, cobalt | Product UI | Frosted pale shape over a solid saturated one; the overlap blurs. Depth with no shadow or detail |
| 5 | AlignUI design system pages | B2B, designers | White cards stacked on a multi-hue aurora gradient; editorial three-column layout |
| 6 | Floating spheres | Background art | Mostly white, with frosted spheres and a few saturated blue ones; depth from blur |
| 7 | "Annual Business Summit 2025" poster | Event attendees | Blurred, grainy stacked arcs behind a clear text grid; black headline with the year in blue |
| 8 | 3D glass folders | Product marketing | Glossy translucent blue folders, three deep |
| 9 | HITRRA brand page | B2B | White-to-blue corner gradient, tab-shaped labels, pill chips with gradient fills, navy section |
| 10 | Line-and-gradient concept icons | B2B, tech | Thin indigo outlines with gradient fills (orbits, layers, cubes); small widely spaced capitals as labels |
| 11 | Yodiz glass icons (Viktoria Osharina) | Product UI | Same glass-over-solid idea as #4, plus fine grain and soft shadows |
| 12 | Blurred S-shaped light stroke | Background art | One soft flowing line of blue light on white |
| 13 | Icecubes brand palette and gradients | Brand system | One ramp, white → lavender → periwinkle → navy, shown as swatches and soft mesh gradients |
| 14 | Jet app story cards | Consumers and B2B | Tall cards with blue and lavender mesh gradients, light lowercase headlines, a logo made of dots on a sphere |

## Trait read

- **Color and light.** Almost everything sits in one blue family: periwinkle (~#7B6CF0), cobalt (~#0A3BFF in #4 and #11), sky (~#6EC3FF) and lavender (~#DCDDFB), with navy (~#1B2160 in #9 and #13) to anchor it. Light is soft and diffuse: mesh gradients, glows and blur, with no hard edges. It usually comes from one corner or one soft source and fades to white or very pale gray (#1, #7, #9, #12).
- **Shape language.** Circles, spheres and arcs dominate (#2, #6, #7, #10, #14). Corners are large and soft. Scale contrast comes from one big form against small ones.
- **Illustration and imagery.** Glass over solid (#4, #8, #11): a frosted pale layer overlapping a saturated shape, blurring where they meet. Line plus gradient (#10) is the B2B version. There are no people anywhere in the set.
- **Texture and depth.** Fine grain (#7, #11), a faint diamond grid (#1), blur for depth (#6), and soft colored shadows instead of gray ones (#11).
- **Typography voice.** Clean geometric or neo-grotesk sans, set large. Two camps: bold display (#1, #7) and light or thin display (#2, #5, #14). Small capitals with wide letter spacing as labels (#1, #9, #10).
- **Composition and rhythm.** One large calm area; the gradient fills one region and type sits on the quiet side (#1, #7, #9). Lots of white. Text blocks align to a simple grid (#7).
- **Motion** (from stills only). #3, #12 and #14 suggest slow drifting light. Nothing snappy.
- **Iconography.** Rounded, filled, two-layer glass icons (#4, #11), or thin outlines with gradient fill (#10).
- **Mood.** Calm, luminous, trustworthy. It must never become cold or clinical.

## Across the set

**What most of them share**
1. One blue family with a navy anchor, and almost no other hues. #1, #3, #4, #9, #11, #13, #14
2. Soft light from a single source, fading to white. #1, #3, #7, #12, #13, #14
3. Circles and arcs as the main shapes. #2, #6, #7, #10, #14
4. Frosted glass layered over solid color. #4, #6, #8, #11
5. A big calm area, with text on the quiet side. #1, #3, #7, #9

**Where they disagree**

| Tension | Fits Thrive better | Why |
|---|---|---|
| Electric cobalt (#4, #11) vs soft periwinkle (#1, #13) | Periwinkle, with `fill/brandStrong` (#4754EB) as the deepest solid | Cobalt is louder than Thrive's calm tone; #4754EB gives the same glass-over-solid contrast and already carries white text |
| Light or thin type (#2, #5, #14) vs bold (#1, #7) | Bold headings, Medium reading text | Members are often older with low digital confidence; the library already sets Medium as the lightest weight |
| Cool grayscale or metallic (#2) vs color | Color | Gray reads as clinical, the one mood to avoid |
| Multi-hue aurora with peach and pink (#5) vs one blue family | One blue family for members; aurora at most for B2B | Fewer hues keep Thrive recognizable and print more predictably |

## Draft principles

| # | Principle | Thrive coverage |
|---|---|---|
| P1 | **Stay in one blue family, anchored by navy,** so every piece reads as Thrive at a glance. | Library: `illo/brandMid` #6773EE, `illo/brandMidWeak`, `illo/brandWeak`, `illo/brandWeaker`, `background/inverse` #1A2066 (close to the navy in #9 and #13). A lighter **sky** step is new (proposed) |
| P2 | **Light comes from one soft source and fades to white,** so the eye lands on the message, not the background. | Library: `gradientBG` weak / Default / strong. The "two lights" recipe is Periwinkle Hour (proposed) |
| P3 | **Glass over solid:** a frosted pale layer overlapping one saturated shape, so depth reads without shadows or extra detail. | Periwinkle Hour "frost over solid color" (proposed). Library `iconContainer` and line icons could be the base layer |
| P4 | **Build with circles and arcs,** so shapes feel calm and human and echo the member hub. | Periwinkle Hour hub and voice-ball orbs (proposed) |
| P5 | **Keep one large calm area and put text on the quiet side,** so long copy and disclaimers stay readable. | Library spacing scale; Periwinkle Hour "text stays on the calm side" (proposed) |
| P6 | **Big confident headline, small spaced-out capital labels,** so the order of reading is obvious at arm's length. | Library Bold heading styles. A tracked capitals label style isn't confirmed in the library (proposed) |
| P7 | **One saturated moment per composition,** so it means something (the member, or the call to action). | Periwinkle Hour "one saturated circle per image" (proposed) |
| P8 | **A whisper of grain on large gradients,** so they feel tactile on screen and don't band in print. | New (proposed) |

## Who each principle suits

- **Members (restraint):** P1, P2 (`gradientBG` Default, never past strong), P4, P5, P7. P3 only for icons and spot illustrations, and only if the shape and any glyph keep 3:1 contrast against the background at small sizes.
- **B2B (fuller atmosphere):** everything, plus aurora backgrounds like #5, 3D glass like #8, line-and-gradient concept icons like #10, gradient pill chips like #9, and dark navy stages.

## Don't take

- Light or thin weights for anything people need to read (#2, #5, #14).
- Small white text over mid-tone gradients (the bottom labels in #1, the body copy in #14). This likely fails 4.5:1.
- Grayscale metallic surfaces (#2): they read as clinical.
- Peach and pink aurora hues (#5) on member pieces.
- Other brands' marks and logo ideas (#3, #13, #14's dot sphere) as anything more than a reminder that Thrive's sunflower dots already do this.
- Social-post tropes ("follow for more", "save it for later") and hairline grids that vanish in print (#1).

## Print warning

Soft, blurred gradients are the hardest thing here to print. Banding and color shifts are likely in CMYK. Build print gradients only from the print-safe swatches (#7682BC, #B4BBDF, #D6DDF0, #3B458F), add fine grain (P8), and proof periwinkle and sky before committing.

## Try next

1. **designer (explore): glass icon study.** Put a frost layer over a solid `fill/brandStrong` shape, using library line icons as the glyph. Test at 24 px and 48 px, and at 0.5 in printed. Label it (proposed).
2. **designer (explore): two generative scripts** in `generative/`:
   - `flowLight`: a seeded soft S-curve light stroke, after #12.
   - `sunflowerSphere`: golden-angle dots wrapped on a sphere, close to #14 and already part of Periwinkle Hour's family.
3. **designer (system): a "sky" step in the ramp** (lighter, cooler blue) for digital only. Include a CMYK proof and contrast checks, and write it up as a Brand Proposals row.

**Overall:** this set mostly *confirms* Periwinkle Hour (one blue family, soft single-source light, circles, frost over solid). That's useful evidence for maturing it into an approved v1. The real new ideas are the sky step (P1), the tracked capital labels (P6) and grain (P8).
