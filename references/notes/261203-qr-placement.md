# Collateral: QR code placement

Reader note · 2026-12-03 · mode: collateral · 1 reference pasted in chat by Sophia (no file, no link), compared with the Mercy Care v5 QR blocks in [SB] (`2771:29582` cardstock back, `2771:29652` flyer back, both built from `tpl/CTA Block`).

Sophia's read: the reference places the QR "clean and straightforward"; our QR container "looks outdated slightly". Sizes are **estimated** from a photo of a printed flyer.

## The reference

| # | What it is | Who it's for | Why it's worth keeping |
|---|---|---|---|
| Q1 | Letter flyer for a property agency (logo top left, tilted photo collage, "About Us" and "Our Service" text, QR, full-bleed teal footer with socials, address, phone and email) | Consumers | The QR is a bare code on the page: no card, no tile, no label panel |

## How Q1 places the QR

- **No container.** The code sits straight on the white page. The page itself is the quiet zone.
- **On the grid.** Its right edge lines up with the right edge of the "About Us" text block above it. It sits in the gutter to the right of the "Our Service" copy, filling the space the shorter text leaves.
- **Sized to the text beside it.** It's about as tall as the "Our Service" heading plus its body, roughly 1.3–1.5 in on a letter page.
- **Separate from contact details.** Phone, email and address live in the full-bleed footer band, not stacked under the QR. The band does the job a box would do: it frames the call to action and closes the page.
- **Black on white.** Full contrast with no brand tint on the code.

## Our QR block today (`tpl/CTA Block`)

- Box in a box: a filled dark navy rounded card, then a white rounded tile with its own padding around the code. That's two radii, two fills and two paddings for one code, which reads as a 2018-era app widget.
- Everything stacked and centered in one card: label, then code, then phone number, then hours. On the cardstock back it's the heaviest dark shape on the panel, so it fights the headline for attention.
- The horizontal variant (`2771:29582`) is cleaner but still a filled card.
- **Content issues found while comparing (separate fixes):**
  - The phone in the flyer's stacked block is 1-888-781-3839, a fourth enrollment number next to the three the brand designer found.
  - The layer under it is still named "1-800-000-0000".
  - There's no "(TTY: 711)" in either block.

## Draft principles

- **Q-P1 · The page is the container.** Place the QR directly on a light page or panel background. No card behind it and no tile around it. If the background is dark or busy, use a single plain white area with no radius, just big enough for the quiet zone.
- **Q-P2 · Align it to the grid, not the middle.** Its edge meets a text column or the safe margin, never centered in a box. Its height matches a neighbouring text block.
- **Q-P3 · Contact details go in a band.** Phone (with "(TTY: 711)"), hours and URL sit in a full-width footer band or a text line beside the code, not stacked inside a QR card.
- **Q-P4 · Pure black on white.** No brand tint, gradient or logo in the code unless it's tested on the actual print.

## Who each principle suits

- **Members (Medicaid, D-SNP):** Q-P1 to Q-P4, **plus a short visible label**, for example "Scan to enroll" set beside or just above the code in the library body style. Q1 has no label. That works for consumers who know QR codes, but not for members with low digital confidence. Keep the phone number at least as prominent as the QR: many members will call, not scan.
- **B2B:** all four as they are. A label is optional.

## Don't take

- Q1's tilted photo collage, stock building and grey squares. Only the QR placement and the footer band are the lesson.
- Q1's separators ("Phone ::"). Use plain labels.

## Print and scan checks

- Minimum 0.8 in (about 2 cm) printed; aim for 1–1.25 in on member pieces.
- Quiet zone of at least 4 modules on every side, kept clear of bleed, folds and trim.
- Use the client's tracked QR, never a placeholder (`tpl/CTA Block` still holds a Wikipedia placeholder).
- Test-scan the final export from about 12 in away.

## Try next

1. **designer (system):** propose a `qrCta` replacement for `tpl/CTA Block` with two variants: inline (QR on the page, label and phone beside it) and footer band (QR above a full-width contact band). Mock both on the Mercy Care flyer back and cardstock back, and write it up as a Brand Proposals row.
2. **designer (redesign):** in new builds, apply Q-P1 to Q-P4 instead of placing `tpl/CTA Block` as it is, and list it as a brand proposal until the library has it.
