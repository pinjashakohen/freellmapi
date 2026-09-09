#!/usr/bin/env bash
# One-command setup for both MCP servers: install deps, build, verify they run.
# Safe to re-run. Required after any fresh clone or new container, because
# node_modules/ and dist/ are gitignored and do not survive.
#
#   bash mcp-servers/setup.sh
set -euo pipefail

cd "$(dirname "$0")"

for server in google-veo social-post; do
  echo "==> $server: installing dependencies"
  (cd "$server" && npm install --silent)
  echo "==> $server: building"
  (cd "$server" && npm run build)
done

echo
echo "==> verifying servers boot and speak MCP"
node smoke-test.mjs

echo
echo "Both servers built at:"
echo "  $(pwd)/google-veo/dist/index.js"
echo "  $(pwd)/social-post/dist/index.js"
echo
echo "Add either path to claude.ai -> Settings -> Connectors, or to an n8n MCP Client Tool node."
echo "Remember to set GEMINI_API_KEY / METRICOOL_API_TOKEN / METRICOOL_USER_TOKEN in the connector env."
