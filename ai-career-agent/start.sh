#!/usr/bin/env bash
# AI Career Agent — one-click local start (Mac/Linux)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

# Fixed port — always pass an explicit value (bare `--port` exits 2).
PLAY_URL="http://127.0.0.1:3847/ai-career-agent/playground"
PORTAL_URL="http://127.0.0.1:3847/ai-career-agent/v1/channels/portal/"

echo
echo "============================================================"
echo "  AI CAREER AGENT — inicio local"
echo "============================================================"
echo "  pasta: $ROOT"
echo

if ! command -v node >/dev/null 2>&1; then
  echo "[ERRO] Node.js nao encontrado. Instale Node 22+ em https://nodejs.org"
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
if [[ "$NODE_MAJOR" -lt 22 ]]; then
  echo "[ERRO] precisa Node.js 22+. Voce tem: $(node -v)"
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "[ERRO] npm nao encontrado (vem com o Node.js)."
  exit 1
fi

echo "[1/4] Node OK: $(node -v)"
echo
echo "[2/4] npm install..."
npm install

echo
echo "[3/4] Login Cursor..."
node scripts/ensure-login.mjs

echo
echo "[4/4] Subindo playground..."
echo
echo "############################################################"
echo "#"
echo "#   PLAYGROUND (chat):"
echo "#   ${PLAY_URL}"
echo "#"
echo "#   PORTAL (vagas + Telegram):"
echo "#   ${PORTAL_URL}"
echo "#"
echo "############################################################"
echo
echo "Telegram: ./setup-telegram.sh depois, se quiser o bot no celular."
echo

# Best-effort open after delay (in addition to --web)
(sleep 10 && (command -v open >/dev/null && open "$PLAY_URL" || command -v xdg-open >/dev/null && xdg-open "$PLAY_URL" || true)) >/dev/null 2>&1 &

echo "Comando: npx --yes \"@grok/agent-sdk@0.7.7\" dev . --web --port 3847"
echo
exec npx --yes "@grok/agent-sdk@0.7.7" dev . --web --port 3847
