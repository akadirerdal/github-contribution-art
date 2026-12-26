#!/usr/bin/env sh
# Thin wrapper that forwards every argument to github-art.js.
# Usage: sh examples/run.sh --out ./dev-journal --bg 40 --days 365
set -eu
DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
exec node "$DIR/../github-art.js" "$@"
