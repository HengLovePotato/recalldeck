#!/usr/bin/env bash
# Re-render docs/diagrams/*.mmd to SVG with the Mermaid CLI.
# Usage: scripts/render-diagrams.sh   (needs Node; downloads @mermaid-js/mermaid-cli via npx)
# Set PUPPETEER_CONFIG to a JSON file to use a system Chrome, e.g.
#   {"executablePath":"/usr/bin/google-chrome","args":["--no-sandbox"]}
set -euo pipefail
cd "$(dirname "$0")/../docs/diagrams"
args=(-b white -t neutral -q)
if [[ -n "${PUPPETEER_CONFIG:-}" ]]; then args+=(-p "$PUPPETEER_CONFIG"); fi
for f in *.mmd; do
  echo "rendering $f"
  npx --yes @mermaid-js/mermaid-cli@11 -i "$f" -o "${f%.mmd}.svg" "${args[@]}"
done
