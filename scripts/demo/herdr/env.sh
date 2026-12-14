# Sourced by up, agents, shot, down and run. It points herdr-app and hc at
# one demo window and one demo core, never at the person's own.
#
# HERDR_DEMO       demo name, [a-z0-9-], at most 12 characters (default: demo)
# HERDR_DEMO_ROOT  parent folder of every demo (default: /tmp/herdr-demo).
#                  Keep it short: the core socket path must fit in 103 bytes.

DEMO_NAME="${HERDR_DEMO:-demo}"
case "$DEMO_NAME" in
  *[!a-z0-9-]* | "") echo "HERDR_DEMO must use a-z, 0-9 and -: $DEMO_NAME" >&2; exit 2 ;;
esac
[ "${#DEMO_NAME}" -le 12 ] || { echo "HERDR_DEMO is longer than 12 characters" >&2; exit 2; }

DEMO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
DEMO_ROOT="${HERDR_DEMO_ROOT:-/tmp/herdr-demo}/$DEMO_NAME"
USER_CORE_JSON="$HOME/.local/state/herdr-core/default/core.json"
USER_CORE_SOCK="$HOME/.local/state/herdr-core/default/default.sock"

# The person's terminal hands its own core socket and address to children.
# The demo must not inherit them.
unset HC_TERMINAL_SOCKET HC_TERMINAL_ID HC_SCOPE HERDR_ENV HERDR_SOCKET_PATH HERDR_PANE_ID

export HERDR_APP_HOME="$DEMO_ROOT/home"
export HC_SESSION="hd-$DEMO_NAME"
export XDG_STATE_HOME="$DEMO_ROOT/st"
export XDG_CONFIG_HOME="$DEMO_ROOT/cf"
export HERDR_TELEMETRY=0

DEMO_CORE_DIR="$XDG_STATE_HOME/herdr-core/$HC_SESSION"
DEMO_AGENTS="$DEMO_ROOT/agents"
DEMO_WORLD="$DEMO_ROOT/world"
DEMO_APP_PID_FILE="$DEMO_ROOT/app.pid"

json_field() { python3 -c 'import json,sys
try: d=json.load(sys.stdin)
except ValueError: d=None
for k in sys.argv[1].split("."): d=d.get(k) if isinstance(d,dict) else None
print("" if d is None else d)' "$1"; }

# Prints the demo core id, or fails when the core that answers is the
# person's core or a core outside DEMO_ROOT.
demo_core_guard() {
  local live demo mine
  live="$(hc server status --json 2>/dev/null | json_field core.id)"
  demo="$(json_field id < "$DEMO_CORE_DIR/core.json" 2>/dev/null)"
  mine="$(json_field id < "$USER_CORE_JSON" 2>/dev/null)"
  if [ -z "$live" ] || [ "$live" != "$demo" ] || [ "$live" = "$mine" ]; then
    echo "refusing: the core that answers ($live) is not the demo core ($demo)" >&2
    return 1
  fi
  echo "$live"
}

# One line about the person's default core: its id, its pid, its live
# terminals and the size of `hc ls --json`. up prints it at its start and
# at its end, so that you can compare before and after. It only reads: `hc server status` starts
# a core that does not run, so it asks hc only when a process listens on the
# socket of that core.
user_core_report() {
  local status ls
  if ! lsof -t -U -a "$USER_CORE_SOCK" >/dev/null 2>&1; then
    echo "user core: not running"
    return 0
  fi
  status="$(env -u HC_SESSION -u XDG_STATE_HOME -u XDG_CONFIG_HOME -u HC_SOCKET hc server status --json 2>/dev/null)"
  ls="$(env -u HC_SESSION -u XDG_STATE_HOME -u XDG_CONFIG_HOME -u HC_SOCKET hc ls --json 2>/dev/null)"
  printf 'user core %s pid %s: %s live, hc ls --json %s bytes\n' \
    "$(json_field core.id <<<"$status")" "$(json_field pid <<<"$status")" \
    "$(json_field live <<<"$status")" "$(printf '%s' "$ls" | wc -c | tr -d ' ')"
}

# Prints the pid of the demo window: the process that listens on the
# herdr-app.sock of the demo home. Prints nothing when no demo window runs.
demo_app_pid() {
  [ -S "$HERDR_APP_HOME/herdr-app.sock" ] || return 0
  lsof -t -U -a -c Herdr "$HERDR_APP_HOME/herdr-app.sock" 2>/dev/null | head -1 || true
}
