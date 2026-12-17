#!/bin/sh
# Wake one stopped Claude Code session in the background. Usage: revive.sh <session id> [first message]
# Flags only on the first background start (bgSince absent in the session file); a stray copy is stopped.
id="$1"; shift
msg="${1:-clock-out woke this session so its scheduled jobs keep firing. Call CronList, re-create any job that is missing, re-register a recurring job that expires within a day, report in one line, then stop.}"
root="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/clock-out"
file="$root/sessions/$id.json"
settings="$root/app-settings.json"

# the permission chosen in the app: bypass, or work mode with the allowed tools. jq reads it; without jq it is work mode alone
setting() { command -v jq >/dev/null 2>&1 && jq -r "$1" "$settings" 2>/dev/null; }

# the id of a copy claude started instead of the session. It can also come up without being called one: the id reported is
# then not the session's own
copy_in() {
  found=$(printf '%s\n' "$1" | sed -n 's/.*started a copy as \([A-Za-z0-9]*\).*/\1/p' | head -n 1)
  [ -n "$found" ] || found=$(printf '%s\n' "$1" | sed -n 's/.*backgrounded · \([0-9A-Za-z_-]*\).*/\1/p' | head -n 1)
  case "$id" in "$found"*) found="" ;; esac
  printf '%s' "$found"
}

set --
if [ -f "$file" ] && ! grep -q '"bgSince"' "$file"; then
  if [ "$(setting '.permission.mode // empty')" = "bypass" ]; then
    set -- --dangerously-skip-permissions
  else
    allowed=$(setting '(.permission.allowedTools // []) | join(",")')
    [ -z "$allowed" ] || set -- --allowedTools "$allowed"
    set -- "$@" --permission-mode acceptEdits
  fi
fi
out=$(claude --bg --resume "$id" "$@" "$msg" 2>&1) || { echo "revive $id failed: $out"; exit 1; }
copy=$(copy_in "$out")
if [ -n "$copy" ]; then
  # with the copy still up, waking the session too would run every job twice
  claude stop "$copy" >/dev/null 2>&1 || { echo "revive $id failed: copy $copy did not stop"; exit 1; }
  out=$(claude --bg --resume "$id" "$msg" 2>&1) || { echo "revive $id failed after copy $copy"; exit 1; }
  second=$(copy_in "$out")
  if [ -n "$second" ]; then
    claude stop "$second" >/dev/null 2>&1 || echo "copy $second did not stop"
    echo "revive $id failed: claude started a copy twice"; exit 1
  fi
fi
echo "revive $id: woken${copy:+ (copy $copy stopped)}"
