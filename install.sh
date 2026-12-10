#!/bin/sh
# Copy the runtime files of the mod into the Herdr app folder.
# It checks a temp copy first, keeps settings.json, and changes nothing on a failure.
set -eu

here=$(cd "$(dirname "$0")" && pwd)
home=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
dst=$home/mods/switcher
files="mod.json main.js match.js badges.js"

for f in $files; do
  if [ ! -f "$here/$f" ]; then
    echo "$here/$f is missing. Run install.sh from a full clone of the repo." >&2
    exit 1
  fi
done
if ! command -v herdr-app >/dev/null 2>&1; then
  echo "herdr-app is not on your PATH. Install the Herdr app first: https://herdr.dev" >&2
  exit 1
fi
if [ -e "$dst" ] && [ ! -f "$dst/main.js" ]; then
  echo "$dst exists and is not this mod, so it did not change. Move it away, then run install.sh again." >&2
  exit 1
fi

tmp=$(mktemp -d "${TMPDIR:-/tmp}/switcher.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
for f in $files; do cp "$here/$f" "$tmp/$f"; done
if ! HERDR_APP_HOME=$home herdr-app check "$tmp"; then
  echo "herdr-app check failed on the files, so $dst did not change." >&2
  exit 1
fi

mkdir -p "$dst"
for f in $files; do cp "$tmp/$f" "$dst/.$f.new"; done
for f in $files; do mv -f "$dst/.$f.new" "$dst/$f"; done
echo "Installed the switcher mod into $dst"
echo
echo "Next steps. This script does not do them:"
echo "  1. Add \"cmd-k\": \"mod.open:switcher\" to the \"global\" block of $home/keys.json."
echo "  2. Run: herdr-app check $dst"
echo "  3. To show a state badge on each row, install herdr-agent-badges."
