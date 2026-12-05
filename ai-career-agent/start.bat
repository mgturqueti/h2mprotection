@echo off
REM AI Career Agent — one-click local start (Windows 10+)
chcp 65001 >nul
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

REM Hardcode port (do NOT use %PORT% on the npx line — empty env PORT
REM produced `dev . --web --port` with no value and exit 2 on Windows).
set "PLAY_URL=http://127.0.0.1:3847/ai-career-agent/playground"
set "PORTAL_URL=http://127.0.0.1:3847/ai-career-agent/v1/channels/portal/"

echo.
echo ============================================================
echo   AI CAREER AGENT — inicio local ^(Windows^)
echo ============================================================
echo   Pasta: %CD%
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERRO] Node.js nao encontrado.
  echo        1^) Instale Node.js 22 LTS: https://nodejs.org
  echo        2^) Marque a opcao "Add to PATH"
  echo        3^) FECHE e abra de novo o Explorer / Prompt
  echo        4^) Rode start.bat de novo
  echo.
  pause
  exit /b 1
)

for /f "delims=" %%V in ('node -p "process.versions.node.split('.')[0]" 2^>nul') do set "NODE_MAJOR=%%V"
if not defined NODE_MAJOR set "NODE_MAJOR=0"
if %NODE_MAJOR% LSS 22 (
  echo [ERRO] Precisa Node.js 22 ou mais novo. Voce tem:
  node -v
  echo        Instale https://nodejs.org ^(LTS 22^), feche o Prompt e tente de novo.
  echo.
  pause
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo [ERRO] npm nao encontrado. Reinstale Node.js 22 com a opcao PATH marcada.
  echo.
  pause
  exit /b 1
)

echo [1/4] Node OK: 
node -v
echo.

echo [2/4] npm install ^(primeira vez pode demorar 1-3 min^)...
call npm install
if errorlevel 1 (
  echo.
  echo [ERRO] npm install falhou.
  echo        - Confira a internet
  echo        - Apague a pasta node_modules e rode start.bat de novo
  echo        - Nao use Bun; use so o Node/npm
  echo.
  pause
  exit /b 1
)
echo        npm install OK.
echo.

echo [3/4] Verificando login Cursor...
node scripts\ensure-login.mjs
if errorlevel 1 (
  echo.
  echo [ERRO] Sem login Cursor o chat do modelo nao funciona.
  echo        Tente:  login.bat
  echo        Se o navegador travar, use API key ^(ver INSTALL.md^).
  echo.
  pause
  exit /b 1
)
echo.

echo [4/4] Subindo playground local...
echo.
echo ############################################################
echo #
echo #   PLAYGROUND (chat):
echo #   %PLAY_URL%
echo #
echo #   PORTAL (vagas + Telegram):
echo #   %PORTAL_URL%
echo #
echo ############################################################
echo.
echo Telegram: rode setup-telegram.bat depois, se quiser o bot no celular.
echo Deixe esta janela ABERTA enquanto usar o agente.
echo.

REM Abre o navegador apos o servidor ter tempo de subir (alem do --web do SDK)
start "AI-Career-Playground" /MIN cmd /c "timeout /t 10 /nobreak >nul & start \"\" \"%PLAY_URL%\""

echo Comando: npx --yes "@grok/agent-sdk@0.7.7" dev . --web --port 3847
echo.
call npx --yes "@grok/agent-sdk@0.7.7" dev . --web --port 3847
set "EXITCODE=%ERRORLEVEL%"

echo.
echo ############################################################
echo #  Servidor encerrou ^(codigo %EXITCODE%^).
echo #  Para usar de novo: rode start.bat
echo #  Link do playground era:
echo #  %PLAY_URL%
echo ############################################################
echo.
pause
exit /b %EXITCODE%
