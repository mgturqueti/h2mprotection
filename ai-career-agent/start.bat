@echo off
REM AI Career Agent — one-click local start (Windows)
setlocal EnableExtensions
cd /d "%~dp0"

echo ==> AI Career Agent (local)
echo     pasta: %CD%
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo ERRO: Node.js nao encontrado.
  echo Instale Node 22+ em https://nodejs.org e abra um novo Prompt de Comando.
  pause
  exit /b 1
)

for /f "tokens=1 delims=v." %%A in ('node -v') do set NODE_MAJOR=%%A
REM node -v looks like v22.11.0 — strip leading v via tokens above may leave empty; use node -p
for /f "delims=" %%V in ('node -p "process.versions.node.split('.')[0]"') do set NODE_MAJOR=%%V
if %NODE_MAJOR% LSS 22 (
  echo ERRO: precisa Node.js 22+. Voce tem:
  node -v
  echo Instale a versao 22 LTS em https://nodejs.org
  pause
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo ERRO: npm nao encontrado ^(vem com o Node.js^).
  pause
  exit /b 1
)

echo ==> npm install ^(primeira vez pode demorar^)...
call npm install
if errorlevel 1 (
  echo ERRO: npm install falhou.
  pause
  exit /b 1
)

echo.
echo ==> Iniciando playground local ^(Agent SDK dev^)...
echo     Telegram e OPCIONAL. Sem TELEGRAM_BOT_TOKEN o chat local ainda busca vagas.
echo     Se o navegador nao abrir, use o link 'playground' impresso abaixo.
echo.
echo     Dica: se o modelo pedir login, em outro terminal rode:
echo       npx --yes "@grok/agent-sdk@0.7.7" login
echo.

call npx --yes "@grok/agent-sdk@0.7.7" dev . --web
set EXITCODE=%ERRORLEVEL%
echo.
if not %EXITCODE%==0 (
  echo O servidor encerrou com codigo %EXITCODE%.
  pause
)
exit /b %EXITCODE%
