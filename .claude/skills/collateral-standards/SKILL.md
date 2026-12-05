---
name: collateral-standards
description: Industry standards and the definition of done for Thrive client collateral (print, mail, digital, health plan member materials). Load for every collateral build, review, audit, or adaptation.
---

# Collateral standards

**Two rule sets.** This file covers everything, and its build rules (typography weights, Figma styles, print frames) are for pieces built in Figma. Decks built as native PowerPoint files (.pptx) also follow [`pptx.md`](pptx.md) in this skill: where it differs (file location, tools, type weights, checking), it wins for decks. Read it whenever the piece is a .pptx.

| Area | Standard |
|---|---|
| Accessibility | WCAG 2.2 AA. Text contrast 4.5:1, or 3:1 for large text (18pt+, or 14pt+ bold). Never color alone. Alt text on digital images. Live text in email. |
| Plain language | Short sentences, everyday words. Check reading level against the client's requirement (often about 6th grade for Medicaid members). |
| Health plan member materials | Medicaid managed care (42 CFR 438.10): 12pt minimum font, plus language and large-print taglines. Medicare follows CMS communications and marketing guidelines. Client rules and state contracts are the final authority. State approval takes about 30 days. |
| Print | Designed in RGB with the Thrive Print-Safe Colors swatches; the exporter converts to CMYK (PDF/X, printer's profile, 100% K body text). 300 dpi images. 0.125" bleed. 0.125"–0.25" safe margin. Print-ready PDF with fonts embedded. Periwinkle and mint proofed in CMYK. |
| Mail | USPS address block and postage placement for mailers and postcards. |
| Digital | Platform-native sizes and safe zones for social. Email at 600 px, single column, live text, checked in dark mode. Email starts from the DES-80 standard template. |
| Brand | Design Library components and tokens, approved templates, the naming rule. Periwinkle Hour only as a labeled proposal. |
| Phone numbers | Every member-facing phone number is followed by "(TTY: 711)". Numbers match across a set. |
| Devices | TCL and Samsung only. |

## Typography (Figma)

For .pptx decks, see the Typography section of `pptx.md`: decks use the static General Sans files (Medium for Regular, Semibold for Bold), because PowerPoint can't draw General Sans Variable at those weights, and their own Deck scale (proposed), because the Desktop scale is too small for a 1920 × 1080 slide.

Source: Design Library, Typography page (`2qInscNwKFev5GvfLGyI0d`, node `467:384`). Font: **General Sans Variable** only. Always apply the library text styles; this table is for checking them.

| Style | Mobile (px) | Desktop (px) | Print | Bold weight | Regular weight | Letter spacing |
|---|---|---|---|---|---|---|
| Display | 40/48 | 56/64 | 34/42 | 620 | 500 | −1 |
| Heading 1 | 36/44 | 40/48 | 30/36 | 620 | 500 | −0.5 |
| Heading 2 | 28/36 | 32/40 | 22/28 | 620 | 500 | 0 |
| Heading 3 | 24/32 | 24/32 | 18/24 | 620 | 500 | 0 |
| Heading 4 | 20/28 | 20/28 | 14/20 | 620 | 500 | 0 |
| Small | 16/24 | 16/24 | 10.6/16 | 600 | 500 | 0 |
| Tiny | 14/20 | 14/20 | 8/12 | 600 | 500 | 0 |
| UPPERCASE | 11/14 | 11/14 | 6/8 | 600 | – | +0.3 |

**Which scale:** Mobile for phone and app screens, including phone mockups inside collateral. Desktop for web, email and social, and for slides built in Figma. Print for anything printed. Native .pptx decks use the Deck scale in `pptx.md`.

**Hierarchy:** one Display or Heading 1 per page or panel; headings step down without skipping levels; reading text is Small or Tiny Regular (500); Bold is for headings and short emphasis, never paragraphs. Weights are only 620, 600 and 500. Nothing lighter, nothing heavier.

**Text colors:** `text/strong` #1F2247 for headings and body, `text/weak` #565A86 for secondary, `text/weaker` #696D9B for tertiary, `text/brand` #4754EB for links and accents.

**Conflict with the 12pt floor (flag, don't decide):** the Print scale's Small (10.6), Tiny (8) and UPPERCASE (6) are below the 12pt minimum for Medicaid member materials (42 CFR 438.10). On member-facing print, body text, disclaimers and taglines stay at 12pt or larger even if that means using Heading 4 or a larger style for body copy. Flag every case for Sophia. The smaller print styles are fine for B2B and internal print.

## Point-size conversion for print frames

pt = px × 72 × (physical width in inches ÷ frame width in px). A letter frame 2550 px wide is 300 dpi, so 12pt = 50 px. A frame 612 px wide is 72 dpi, so px = pt.

## Definition of done

- States its one job and how it answers the brief
- Client rules met; required language exactly as approved
- Built from library components and tokens; anything new labeled (proposed)
- Accessibility and plain-language checks pass
- Print or digital specs met for the format
- Self-review done, then the compliance reviewer passes it
- Alignment note included
- Named by the naming rule, earlier versions kept

## Reference pieces

TODO: Sophia picks 3–5 pieces that set the bar. The reader agent writes each entry: Figma link, format, what to copy, what not to copy.
