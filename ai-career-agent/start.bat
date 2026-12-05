@echo off
REM AI Career Agent local start - ASCII CRLF only
setlocal
cd /d "%~dp0"

REM Fail fast if an OLD extract left portal-page under channels.
if exist bot\channels\portal-page.ts (
  echo [ERRO] Arquivo antigo encontrado: bot\channels\portal-page.ts
  echo        Apague a pasta ai-career-agent por completo e extraia o ZIP novo.
  echo        Nao misture com instalacao anterior.
  echo.
  pause
  exit /b 1
)
if exist bot\channels\portal-page.js (
  echo [ERRO] Arquivo antigo encontrado: bot\channels\portal-page.js
  echo        Apague a pasta ai-career-agent por completo e extraia o ZIP novo.
  echo.
  pause
  exit /b 1
)

set AGENT_PORT=3847
set PLAY_URL=http://127.0.0.1:3847/ai-career-agent/playground
set PORTAL_URL=http://127.0.0.1:3847/ai-career-agent/v1/channels/portal/

echo.
echo ============================================================
echo   AI CAREER AGENT - local start
echo ============================================================
echo   Folder: %CD%
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERRO] Node.js not found in PATH.
  echo        Install Node 22 LTS from https://nodejs.org
  echo        Check Add to PATH, then open a NEW Prompt.
  echo.
  pause
  exit /b 1
)

echo [1/4] Node:
node -v
set NODE_MAJOR=0
for /f "delims=" %%V in ('node -p "process.versions.node.split('.')[0]" 2^>nul') do set NODE_MAJOR=%%V
if not defined NODE_MAJOR set NODE_MAJOR=0
if %NODE_MAJOR% LSS 22 (
  echo [ERRO] Need Node.js 22+. You have:
  node -v
  echo        Install https://nodejs.org LTS 22, open a NEW Prompt, retry.
  echo.
  pause
  exit /b 1
)
echo.

echo [2/4] npm install...
call npm install
if errorlevel 1 (
  echo [ERRO] npm install failed.
  pause
  exit /b 1
)
echo.

echo [3/4] Cursor login check...
node scripts\ensure-login.mjs
if errorlevel 1 (
  echo [ERRO] Cursor login required. Run login.bat then start.bat again.
  pause
  exit /b 1
)
echo.

echo [4/4] validate...
call npx --yes "@grok/agent-sdk@0.7.7" validate --dir .
if errorlevel 1 (
  echo [ERRO] validate failed. Fix project then retry.
  pause
  exit /b 1
)
echo.

echo Playground: %PLAY_URL%
echo Portal:     %PORTAL_URL%
echo Keep this window OPEN. Do not click inside it.
echo.

start "aca-play" /MIN cmd /c "timeout /t 10 /nobreak >nul & start %PLAY_URL%"
start "aca-portal" /MIN cmd /c "timeout /t 12 /nobreak >nul & start %PORTAL_URL%"

echo Starting: npx --yes "@grok/agent-sdk@0.7.7" dev . --web --port 3847
echo.
call npx --yes "@grok/agent-sdk@0.7.7" dev . --web --port 3847
set EXITCODE=%ERRORLEVEL%

echo.
echo Server stopped code %EXITCODE%. Run start.bat again to restart.
pause
exit /b %EXITCODE%
