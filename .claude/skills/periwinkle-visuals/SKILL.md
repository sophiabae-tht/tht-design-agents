---
name: periwinkle-visuals
description: "EXPERIMENTAL, NOT FINAL. Periwinkle Hour is a proposed brand direction for Thrive Mobile: palette, gradients, the member hub, generative graphics, glass and isometric illustration, typography, patterns and guardrails. Use only for [SB] explorations, graphic directions and brand proposals; label everything drawn from it (proposed). The Design Library is the source of truth, and this skill is never cited as an approved rule."
---

# Periwinkle visuals: Thrive design rules

> **Experimental.** This is a forked copy for tht-design-agents. Periwinkle Hour is an experimental direction built on the Design Library, which remains the source of truth. Anything taken from here is labeled (proposed) until Sophia finalizes it.

Periwinkle Hour is an experimental direction for how Thrive looks. It is built on the Design Library: logo colors, `illo/*` and semantic tokens, `gradientBG`, the illustration set, the type ramp, radii, and elevation. Almost nothing is new; what this skill adds is how to use those pieces so every surface looks calm, luminous, credible, and clearly Thrive.

**How to use this skill.** Read sections 0–5 below for every job. The original `references/*.md` files aren't available, so look at the source pages in the [SB] Assets / Experimentations Figma file (`6VodVZKdmJr5Q8kmJ7RKeO`) instead:

| Job | Look at |
|---|---|
| The Periwinkle Hour exploration: palette, light, hub, compositions, generative graphics, glass, isometric, patterns | brand direction page `2377:6808` |
| The current, existing Thrive look, to compare against | existing brand visuals page `2392:7098` |
| Type, text color, stats, layout of copy | Design Library text styles (`2qInscNwKFev5GvfLGyI0d`), then the brand direction page |
| Building or editing in Figma | Design Library ✅ Ready to Build components and the `figma-use` skill |

Mentions of "visual-language" or "typography" below refer to the brand direction page.

Items marked **(proposed)** are in use in explorations but not yet in the Design Library. Use them, and mention in your handoff that they're proposals.

## 0. Before designing

1. **Name the one job.** One sentence: what the member or client should understand or do after seeing this.
2. **Know the audience.** Most viewers are Thrive members: Medicaid and Medicare (D-SNP), often older, often low digital confidence, on Thrive-managed Android phones (TCL and Samsung). B2B audiences (health plans, partners, conferences) get richer atmosphere; members get restraint.
3. **Gather constraints first.** Client brand and compliance rules, required disclaimers and regulatory language, print specs, and engineering limits. Client rules override Thrive defaults.
4. **Start from what exists.** Library components, tokens, and the hub before drawing anything new.

## 1. The look in one paragraph

Soft brand light behind the member at the center. Backgrounds carry two faint lights: brand blue low on one side, a mint accent high on the other. The hero image is the **member hub**: one solid periwinkle circle for the member, ringed by white satellites that each hold a thin line icon for a part of their care. Around it, a small family of round, rule-based graphics (voice-ball orbs, flow lines, symmetric curves, sunflower dots) and an isometric glass stack for explaining how Thrive works. Mint means good news. Headings are large and bold; reading text is Medium. Depth comes from stepping tints, white shapes lifted by a brand-tinted shadow, and frost over solid color.

## 2. Core rules

**Color.** Periwinkle ramp plus aquamarine, through tokens only, chosen by role:
- Member circle, icons, headline accents: `illo/brandMid` (#6773EE). Steps: `illo/brandMidWeak` #B1BBEC, `illo/brandWeak` #D9E1F7, `illo/brandWeaker` #EEF0FB.
- Color that carries white text: `fill/brandStrong` #4754EB (white passes at any size). Dark stage: `background/inverse` #1A2066.
- Aquamarine (`illo/accent*`, `fill/accentStrong`) only for success, done, health, upward movement, and the faint second light. Never decoration, never on text alone.
- Never raw hex in Thrive work, except the isometric Fireside render palette (see visual-language) and print. On print, use the values from the Thrive Print-Safe Colors page in Marketing Collateral and name the swatch each one comes from. If a color has no print-safe equivalent, flag it; don't invent one.

**Light.** Use the library `gradientBG` / `gradientBGDesktop` components (weak, Default, strong). Strong is the ceiling for anything members see. Two lights, blue dominant, mint faint and opposite. Dark B2B stage: `gradient/brandDeep` **(proposed)**.

**The hub is the hero.** One saturated circle per image (the member). Satellites are white, equal, and just touch in the hub; icons are library line icons in `icon/brand`. Other arrangements follow the fixed size scale in visual-language. Text stays on the calm side; the hub crops off a corner.

**Elevation and radius.** Library effect styles (sunken, raised, scroll, overlay) and `cornerRadius` variables by role: chips and photos 8, buttons 12, cards 16, soft cards 24. White satellites, chips, and small cards on light or `gradientBG` surfaces use the brand-tinted shadow `brandShadow` **(proposed)**, never a gray one. Full pills and circles belong to illustrations, not UI containers.

**Type.** General Sans via library text styles. Headings use the Bold styles; reading text is Small/Regular or Tiny/Regular (weight 500); nothing lighter. Display XL 80/80 Semibold **(proposed)** for hero numbers only. Details in typography.

**Components.** Use linked library components (Design Library, Thrive Guide, Shipping): `button`, `buttonIcon`, `buttonGroup`, `iconContainer`, `widget`, `cardCheckIn`, chat messages, badges, logo, voice ball. Don't rebuild them from frames. If a variant is missing, build a clearly labeled stand-in and note which component it should become.

**Spacing.** Scale only: 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96.

## 3. Where it applies

| Surface | Audience | Atmosphere | How it shows up |
|---|---|---|---|
| Decks (health plans, conferences, partners) | B2B | Full | Dark dividers on brandDeep with the dark hub cropped; hero-number slides; case-study cards on navy; the isometric stack for how-it-works |
| B2B social, sales one-pagers | B2B | Full | Social series; `gradientBG` strong on light, brandDeep on dark; generative graphics |
| Client collateral | Members via clients | Accent | Arc template (`flyer/arc`, not the curve) with `gradientBG` Default; hub or resource chips as hero. Client rules override |
| Member emails | Members | Accent | `gradientBG` in the header image only; single column, live text |
| Onboarding, celebrations, empty states | Members | Accent | `gradientBG` Default behind the hero; light hub, orb, or success Lottie |
| Widget | Members | Minimal | Library icon or mini hub; no gradient behind text |
| Core task UI (check-ins, chat, forms, shipping, disclaimers) | Members | None | Existing system only |

## 4. Rules by type of work

**Product UI and components.** One Primary button per view. Smallest supported screen first, then the largest font setting. Keep members inside Thrive rather than sending them to partner portals. Translate failures into a calm next step. Show every state (default, loading, empty, error, disabled, and product-specific ones). Flag anything non-standard for engineering.

**Marketing collateral and client work.** Read the client's brand and compliance rules first (for PHW, the CHC/PHW logo comes first and is at least as large as Thrive's). Include required language exactly as approved, such as "(TTY: 711)" after phone numbers. Print: 12pt minimum unless the brief says otherwise, bleed and safe margins, USPS address placement. Show current devices (TCL and Samsung). Template first, then client adaptations.

**Emails.** Start from the standard member email template; partner versions are co-branded variations. Single column, one primary call to action, live text, alt text on every image.

**Decks.** One idea per slide; the headline states the takeaway. Match the established Thrive deck style unless the brief says otherwise. Minimal animation.

**Social.** Series discipline: logo top-left, copy from the top, one hero object (hub, orb, generative graphic, or isometric stack) cropped off a corner. One generative graphic per piece.

## 5. Accessibility floor

- Text contrast at least 4.5:1 (3:1 for large text and meaningful icons). White body text only on `fill/brandStrong` or navy; white on `illo/brandMid` only at large sizes; never white on `illo/brandMidWeak` or lighter for anything a reader needs.
- `text/success` and `text/warning` fail on white: only beside their icon, with the message in `text/strong`.
- Tap targets at least 48dp. Never color alone for state.
- Test at the largest font and display size on TCL and Samsung; layouts reflow, not clip.
- Plain language: short sentences, everyday words.
- Motion is subtle, respects reduce-motion, never animates behind text.

## 6. Guardrails (quick list)

- One member per image; satellites soft and white; icons are library line icons in brand color. No black, navy, or gray outlines in visuals.
- No filler circles: every circle is the member, a satellite with an icon, a light, or an orb in a cluster.
- Tinted lift, not gray: brand-tinted shadow on white satellites; no gray frost.
- Glass needs solid color behind it; frost on plain white is a gray box.
- Mint means good news only.
- Numbers travel with a label and a source line; real stats only.
- Gradient ceiling: `gradientBG` strong for members; heavier fields are B2B only.
- No placeholder art (the old arc, pill, and circle compositions) as finished visuals.
- Isometric: one pose, upright labels, standing objects, real copy beside the stack.
- Tone: for member-facing work, skip dark stages, grids, and network diagrams.
- Print: proof periwinkles and mint in CMYK; add slight grain to gradients.

## 7. Figma conventions

- **Explorations and drafts:** `[typeOfWork]_v[n]/[specificDirection]`, camelCase, no spaces (e.g. `disclaimers_v3/links`).
- **Screens from existing references:** `[existingScreenName]_v[N][a/b]/[direction]-[state]` (e.g. `introCarousel_v2b/badge-closed`). These two conventions are the "naming rule."
- Section titles use an underscore divider (e.g. `05_Typography`, `Social series_4:5`); section containers have transparent fills.
- Explore in [SB] Assets / Experimentations before touching an official file. The Periwinkle Hour reference frames live on its **brand direction** page.
- Auto layout on every container; camelCase component names; component descriptions with states, data rules, and accessibility notes.
- General Sans Variable only. If it can't load through the connection, stop and tell Sophia; don't substitute another font.

## 8. Review checklist (run before sharing)

- [ ] I can state the one job in one sentence; one focal point; three-level hierarchy.
- [ ] Library components, tokens, and styles throughout (or labeled stand-ins); proposals named in the handoff.
- [ ] Atmosphere matches the surface table; strong is the member ceiling.
- [ ] The hero is the hub, an orb, a generative graphic, or the isometric stack, not placeholder shapes.
- [ ] Headings Bold, reading text Medium; text colors bound to text variables; status colors only beside icons.
- [ ] White satellites use the brand-tinted shadow; no filler circles; one generative graphic per piece.
- [ ] Mint only for positive moments; stats real and sourced.
- [ ] Contrast, tap targets, and largest-font testing pass.
- [ ] Client rules, disclaimers, and required language are in and unedited.
- [ ] Frames follow the naming rule; every state is shown; engineering questions flagged.
