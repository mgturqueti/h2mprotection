@echo off
REM Configura Telegram localmente (.env) e mostra setWebhook + ngrok
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"

echo.
echo ============================================================
echo   SETUP TELEGRAM — AI Career Agent (local)
echo ============================================================
echo   Grava so o arquivo .env NESTE PC (nao vai para o GitHub).
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERRO] Instale Node.js 22+ primeiro.
  pause
  exit /b 1
)

set /p BOT_TOKEN=Cole o TELEGRAM_BOT_TOKEN (BotFather): 
if "%BOT_TOKEN%"=="" (
  echo [ERRO] Token vazio.
  pause
  exit /b 1
)

echo.
echo Secret_token: 1-256 chars letras/numeros/_/-
set /p WH_SECRET=Cole o TELEGRAM_WEBHOOK_SECRET: 
if "%WH_SECRET%"=="" (
  echo [ERRO] Secret vazio.
  pause
  exit /b 1
)

set /p CHAT_ID=Chat ID opcional (Enter pula; ou /start no bot depois): 

echo.
echo Gravando .env ...
node scripts\write-telegram-env.mjs
if errorlevel 1 (
  echo [ERRO] Falha ao gravar .env
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   PROXIMOS PASSOS
echo ============================================================
echo.
echo 1) Rode start.bat e deixe aberto
echo 2) Outro Prompt:  ngrok http 3847
echo 3) setWebhook para:
echo    https://SEU-HOST-NGROK/ai-career-agent/v1/channels/telegram/webhook
echo    (secret_token = o TELEGRAM_WEBHOOK_SECRET que voce digitou)
echo 4) No Telegram: /start no seu bot
echo 5) Portal: http://127.0.0.1:3847/ai-career-agent/v1/channels/portal/
echo.
echo Exemplo curl (substitua NGROK_HOST; use token/secret so neste PC):
echo.
echo   curl -sS "https://api.telegram.org/botSEU_TOKEN/setWebhook" -H "content-type: application/json" -d "{\"url\":\"https://NGROK_HOST/ai-career-agent/v1/channels/telegram/webhook\",\"secret_token\":\"SEU_SECRET\",\"allowed_updates\":[\"message\",\"callback_query\"]}"
echo.
echo Detalhes: INSTALL.md
echo.
pause
endlocal
