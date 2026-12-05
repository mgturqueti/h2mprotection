#!/usr/bin/env bash
# AI Career Agent — one-click local start (Mac/Linux)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

echo "==> AI Career Agent (local)"
echo "    pasta: $ROOT"
echo

if ! command -v node >/dev/null 2>&1; then
  echo "ERRO: Node.js nao encontrado."
  echo "Instale Node 22+ em https://nodejs.org e abra um novo terminal."
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
if [[ "$NODE_MAJOR" -lt 22 ]]; then
  echo "ERRO: precisa Node.js 22+. Voce tem: $(node -v)"
  echo "Instale a versao 22 LTS em https://nodejs.org"
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "ERRO: npm nao encontrado (vem com o Node.js)."
  exit 1
fi

echo "==> npm install (primeira vez pode demorar)..."
npm install

echo
echo "==> Iniciando playground local (Agent SDK dev)..."
echo "    Telegram e OPCIONAL. Sem TELEGRAM_BOT_TOKEN o chat local ainda busca vagas."
echo "    Se o navegador nao abrir, use o link 'playground' impresso abaixo."
echo
echo "    Dica: se o modelo pedir login, em outro terminal rode:"
echo "      npx --yes \"@grok/agent-sdk@0.7.7\" login"
echo

exec npx --yes "@grok/agent-sdk@0.7.7" dev . --web
