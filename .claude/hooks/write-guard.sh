#!/bin/sh
# Runs write-guard.mjs. If Node can't be found, ask (never skip the prompt).
NODE_BIN=$(command -v node 2>/dev/null)
if [ -z "$NODE_BIN" ]; then
  for n in "$HOME"/.nvm/versions/node/*/bin/node /opt/homebrew/bin/node /usr/local/bin/node; do
    [ -x "$n" ] && NODE_BIN="$n"
  done
fi
if [ -z "$NODE_BIN" ]; then
  echo '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Write guard could not run, so this asks first."}}'
  exit 0
fi
exec "$NODE_BIN" "$(dirname "$0")/write-guard.mjs"
