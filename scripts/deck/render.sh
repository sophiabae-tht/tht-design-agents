#!/bin/bash
# Renders a .pptx through Microsoft PowerPoint, so every check looks at what
# PowerPoint actually draws:
#   <out-dir>/<name>.pdf            PowerPoint's own PDF
#   <out-dir>/<name>_png/slide-NN.png  one 1920 px image per slide
# then runs the font check on the PDF (exit code 1 if it fails).
#
#   scripts/deck/render.sh decks/DES-123/salesDeck_v1/system.pptx [out-dir]
#
# out-dir defaults to the deck's own folder. Renders one deck at a time (a lock
# keeps parallel agents from driving PowerPoint at once). PowerPoint opens the
# deck briefly and closes it without saving.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
VENV="$ROOT/.venv-deck"
[ -x "$VENV/bin/python" ] && [ -x "$VENV/bin/pdf2png" ] || { echo "Run scripts/deck/setup.sh first" >&2; exit 2; }
[ $# -ge 1 ] && [ -f "$1" ] || { echo "usage: render.sh <deck.pptx> [out-dir]" >&2; exit 2; }

DECK="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
NAME="$(basename "$DECK" .pptx)"
OUT="${2:-$(dirname "$DECK")}"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
PDF="$OUT/$NAME.pdf"
PNG="$OUT/${NAME}_png"

LOCK="${TMPDIR:-/tmp}/tht-deck-render.lock"
for _ in $(seq 1 120); do mkdir "$LOCK" 2>/dev/null && break; sleep 1; done
[ -d "$LOCK" ] || { echo "PowerPoint is busy with another render; try again" >&2; exit 3; }
trap 'rmdir "$LOCK" 2>/dev/null || true' EXIT

# PowerPoint is sandboxed: opening files under ~/Documents asks for access on
# screen. A staging copy in /private/tmp opens without a prompt. The copy gets a
# unique name, because PowerPoint won't open two files with the same name and
# Sophia may have a deck of that name open.
STAGE="/private/tmp/tht-deck-render"
STAGED="render-$$-$(date +%s)"
mkdir -p "$STAGE"
cp "$DECK" "$STAGE/$STAGED.pptx"
trap 'rm -f "$STAGE/$STAGED.pptx" "$STAGE/$STAGED.pdf"; rmdir "$LOCK" 2>/dev/null || true' EXIT
rm -f "$PDF"
# Hand the file over with macOS's own open command, in the background (-g), and
# wait for the deck to appear. PowerPoint's AppleScript open can sit unanswered
# for minutes while the app is in the background.
open -g -a "Microsoft PowerPoint" "$STAGE/$STAGED.pptx"
osascript - "$STAGE/$STAGED.pdf" "$STAGED.pptx" <<'APPLESCRIPT'
on run argv
  set pdfPath to item 1 of argv
  set deckName to item 2 of argv
  tell application "Microsoft PowerPoint"
    set p to missing value
    repeat 90 times
      set openCount to count of presentations
      repeat with i from 1 to openCount
        if name of presentation i is deckName then set p to presentation i
      end repeat
      if p is not missing value then exit repeat
      delay 1
    end repeat
    if p is missing value then error "PowerPoint did not open " & deckName & " within 90 seconds. Check for a dialog in PowerPoint."
    save p in POSIX file pdfPath as save as PDF
    close p saving no
  end tell
end run
APPLESCRIPT
[ -s "$STAGE/$STAGED.pdf" ] && mv "$STAGE/$STAGED.pdf" "$PDF"
rm -f "$STAGE/$STAGED.pptx"
[ -s "$PDF" ] || { echo "PowerPoint did not write $PDF" >&2; exit 4; }

rm -rf "$PNG"
"$VENV/bin/pdf2png" "$PDF" "$PNG"
"$VENV/bin/python" -I "$ROOT/scripts/deck/fontcheck.py" "$PDF"
