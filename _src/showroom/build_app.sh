#!/usr/bin/env bash
# Bundle the showroom JS (three.js r187 + viewer + rooms) into showroom/app.js.
# Needs node and a tools dir with three@0.187.0 and esbuild@0.24.2 (see showroom/README.md).
set -euo pipefail
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
TOOLS="${SHOWROOM_TOOLS:-/workspace/takemi-showroom/tools}"
cd "$TOOLS"
npx esbuild "$REPO/_src/showroom/src/main.js" --bundle --format=esm --minify --target=es2020 \
  --alias:three="$TOOLS/node_modules/three/build/three.module.js" --alias:three/addons="$TOOLS/node_modules/three/examples/jsm" \
  --legal-comments=eof --outfile="$REPO/showroom/app.js"
ls -l "$REPO/showroom/app.js"
