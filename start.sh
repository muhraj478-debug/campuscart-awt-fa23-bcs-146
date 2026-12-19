#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null || { echo 'Install Node.js 24 LTS first: https://nodejs.org'; exit 1; }
if [ ! -d node_modules ]; then npm ci; fi
npm run setup
npm run dev
