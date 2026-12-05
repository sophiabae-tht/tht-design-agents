#!/bin/bash
# One-time setup for the deck tools: a Python venv with python-pptx and pypdf,
# plus a compiled PDF-to-PNG renderer. Both live in .venv-deck/ (git-ignored).
#   scripts/deck/setup.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
VENV="$ROOT/.venv-deck"
[ -x "$VENV/bin/python" ] || python3 -m venv "$VENV"
"$VENV/bin/pip" install -q --disable-pip-version-check -r "$ROOT/scripts/deck/requirements.txt"
swiftc -O "$ROOT/scripts/deck/pdf2png.swift" -o "$VENV/bin/pdf2png"
echo "deck tools ready in $VENV"
