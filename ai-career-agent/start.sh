#!/usr/bin/env bash
# AI Career Agent — one-click local start (Mac/Linux)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

# Fixed port — always pass an explicit value (bare `--port` exits 2).
AGENT_PORT="${AGENT_PORT:-3847}"
PLAY_URL="http://127.0.0.1:${AGENT_PORT}/ai-career-agent/playground"
PORTAL_URL="http://127.0.0.1:${AGENT_PORT}/ai-career-agent/v1/channels/portal/"
RESTART="${ACA_RESTART:-1}"
if [[ "${1:-}" == "--once" ]]; then
  RESTART=0
fi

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

echo "[1/5] Node OK: $(node -v)"
echo

if command -v ss >/dev/null 2>&1; then
  if ss -ltn "( sport = :${AGENT_PORT} )" 2>/dev/null | grep -q LISTEN; then
    echo "[ERRO] Porta ${AGENT_PORT} ja em uso. Feche o outro start.sh / processo."
    exit 1
  fi
elif command -v lsof >/dev/null 2>&1; then
  if lsof -iTCP:"${AGENT_PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "[ERRO] Porta ${AGENT_PORT} ja em uso. Feche o outro start.sh / processo."
    exit 1
  fi
fi
echo "[2/5] Porta ${AGENT_PORT} livre"

echo
echo "[3/5] npm install..."
npm install

echo
echo "[4/5] Login Cursor..."
node scripts/ensure-login.mjs

echo
echo "[5/5] Validando agente..."
npx --yes "@grok/agent-sdk@0.7.7" validate --dir .
echo "       validate OK."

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
echo "Reinicio automatico: $([ "$RESTART" = "1" ] && echo LIGADO || echo DESLIGADO) (use --once para desligar)."
echo

# Best-effort open after delay (in addition to --web)
(sleep 10 && (command -v open >/dev/null && open "$PLAY_URL" || command -v xdg-open >/dev/null && xdg-open "$PLAY_URL" || true)) >/dev/null 2>&1 &
(sleep 12 && (command -v open >/dev/null && open "$PORTAL_URL" || command -v xdg-open >/dev/null && xdg-open "$PORTAL_URL" || true)) >/dev/null 2>&1 &

while true; do
  echo "Comando: npx --yes \"@grok/agent-sdk@0.7.7\" dev . --web --port ${AGENT_PORT}"
  echo
  set +e
  npx --yes "@grok/agent-sdk@0.7.7" dev . --web --port "${AGENT_PORT}"
  code=$?
  set -e
  echo
  echo "############################################################"
  echo "#  Servidor encerrou (codigo ${code})."
  if [[ "$RESTART" == "1" ]]; then
    echo "#  Reiniciando em 5s... Ctrl+C para parar."
    echo "############################################################"
    echo
    sleep 5
    continue
  fi
  echo "############################################################"
  exit "$code"
done
