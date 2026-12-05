#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

echo
echo "============================================================"
echo "  SETUP TELEGRAM — AI Career Agent (local)"
echo "============================================================"
echo "  Grava apenas .env neste PC (nao vai para o Git)."
echo

read -r -p "Cole o TELEGRAM_BOT_TOKEN (BotFather): " BOT_TOKEN
read -r -p "Cole o TELEGRAM_WEBHOOK_SECRET (A-Z a-z 0-9 _ -): " WH_SECRET
read -r -p "Chat ID opcional (Enter pula): " CHAT_ID

export BOT_TOKEN WH_SECRET CHAT_ID
node scripts/write-telegram-env.mjs

echo
echo "Proximos passos:"
echo "  1) start.sh  (deix aberto)"
echo "  2) ngrok http 3847"
echo "  3) setWebhook para:"
echo "     https://NGROK_HOST/ai-career-agent/v1/channels/telegram/webhook"
echo "  4) /start no bot"
echo "  5) Portal: http://127.0.0.1:3847/ai-career-agent/v1/channels/portal/"
echo
echo "Comando setWebhook (substitua NGROK_HOST; use env ja exportado):"
cat <<'CMD'
curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  -H 'content-type: application/json' \
  -d "{\"url\":\"https://NGROK_HOST/ai-career-agent/v1/channels/telegram/webhook\",\"secret_token\":\"${TELEGRAM_WEBHOOK_SECRET}\",\"allowed_updates\":[\"message\",\"callback_query\"]}"
CMD
