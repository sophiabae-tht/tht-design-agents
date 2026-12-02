#!/bin/sh
# Sends a small status event to the agent dashboard. Never blocks or fails Claude.
NODE_BIN=$(command -v node 2>/dev/null)
if [ -z "$NODE_BIN" ]; then
  for n in "$HOME"/.nvm/versions/node/*/bin/node /opt/homebrew/bin/node /usr/local/bin/node; do
    [ -x "$n" ] && NODE_BIN="$n"
  done
fi
[ -n "$NODE_BIN" ] || exit 0
exec "$NODE_BIN" "$(dirname "$0")/report-event.mjs"
