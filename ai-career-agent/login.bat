@echo off
REM Login Cursor only — use when start.bat fails at step [3/4]
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"

echo.
echo ============================================================
echo   LOGIN CURSOR — AI Career Agent
echo ============================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERRO] Instale Node.js 22+ primeiro: https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules\@grok\agent-sdk" (
  echo Instalando dependencias antes do login...
  call npm install
  if errorlevel 1 (
    echo [ERRO] npm install falhou.
    pause
    exit /b 1
  )
)

echo.
echo Opcao A — navegador ^(padrao^):
echo   Vai abrir o site da Cursor. Conclua o login la.
echo.
echo Opcao B — se travar / nao abrir navegador:
echo   1^) Abra https://cursor.com/dashboard
echo   2^) Va em Integrations / API Keys e CRIE uma key
echo   3^) Neste Prompt, rode:
echo        npx --yes "@grok/agent-sdk@0.7.7" login --api-key SUA_CHAVE
echo   ^(Nunca cole a chave no chat do Telegram/WhatsApp/GitHub.^)
echo.
echo Pressione Enter para tentar o login pelo navegador agora...
pause >nul

node scripts\ensure-login.mjs
set "EXITCODE=%ERRORLEVEL%"
echo.
if %EXITCODE%==0 (
  echo OK. Agora rode start.bat para abrir o playground.
) else (
  echo Falhou. Use a Opcao B ^(API key^) acima, depois start.bat.
)
echo.
pause
exit /b %EXITCODE%
