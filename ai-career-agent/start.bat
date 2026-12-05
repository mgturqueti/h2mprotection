@echo off
REM AI Career Agent — one-click local start (Windows 10+)
chcp 65001 >nul
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

REM Reduce accidental freeze when the console is clicked (QuickEdit).
reg add "HKCU\Console" /v QuickEdit /t REG_DWORD /d 0 /f >nul 2>&1

REM Hardcode port (do NOT use %PORT% on the npx line — empty env PORT
REM produced `dev . --web --port` with no value and exit 2 on Windows).
set "AGENT_PORT=3847"
set "PLAY_URL=http://127.0.0.1:%AGENT_PORT%/ai-career-agent/playground"
set "PORTAL_URL=http://127.0.0.1:%AGENT_PORT%/ai-career-agent/v1/channels/portal/"
set "RESTART=1"
if /I "%~1"=="--once" set "RESTART=0"
if /I "%ACA_RESTART%"=="0" set "RESTART=0"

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

echo [1/5] Node OK:
node -v
echo.

echo [2/5] Porta %AGENT_PORT%...
netstat -ano | findstr /R /C:":%AGENT_PORT% .*LISTENING" >nul 2>&1
if not errorlevel 1 (
  echo [AVISO] Algo ja escuta na porta %AGENT_PORT%.
  echo         Feche a outra janela do start.bat OU mate o processo e tente de novo.
  echo         Se o servidor antigo ainda estiver vivo, abra:
  echo         %PORTAL_URL%
  echo.
  pause
  exit /b 1
)
echo        Porta livre.
echo.

echo [3/5] npm install ^(primeira vez pode demorar 1-3 min^)...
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

echo [4/5] Verificando login Cursor...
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

echo [5/5] Validando agente ^(channels/tools^)...
call npx --yes "@grok/agent-sdk@0.7.7" validate --dir .
if errorlevel 1 (
  echo.
  echo [ERRO] validate falhou — o servidor NAO vai subir com este projeto.
  echo        Mensagens tipicas:
  echo        - Channel modules must default-export defineChannel
  echo          ^(so arquivos em bot\channels\ podem ser channels^)
  echo        Corrija o codigo / atualize o ZIP e rode start.bat de novo.
  echo.
  pause
  exit /b 1
)
echo        validate OK.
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
echo Nao clique dentro desta janela ^(evita pausa do console^).
echo.
echo Reinicio automatico: LIGADO ^(passe --once para desligar^).
echo.

REM Abre o navegador apos o servidor ter tempo de subir (alem do --web do SDK)
start "AI-Career-Playground" /MIN cmd /c "timeout /t 10 /nobreak >nul & start \"\" \"%PLAY_URL%\""
start "AI-Career-Portal" /MIN cmd /c "timeout /t 12 /nobreak >nul & start \"\" \"%PORTAL_URL%\""

:serve_loop
echo Comando: npx --yes "@grok/agent-sdk@0.7.7" dev . --web --port %AGENT_PORT%
echo.
call npx --yes "@grok/agent-sdk@0.7.7" dev . --web --port %AGENT_PORT%
set "EXITCODE=%ERRORLEVEL%"

echo.
echo ############################################################
echo #  Servidor encerrou ^(codigo %EXITCODE%^).
echo ############################################################
if "%EXITCODE%"=="0" (
  echo #  Encerrado normalmente.
) else (
  echo #  Veja a mensagem de erro ACIMA ^(ex.: channel invalido, porta^).
)
if "%RESTART%"=="1" (
  echo #  Reiniciando em 5s... Ctrl+C para parar de vez.
  echo ############################################################
  echo.
  timeout /t 5 /nobreak >nul
  goto serve_loop
)

echo #  Para usar de novo: rode start.bat
echo #  Links:
echo #  %PLAY_URL%
echo #  %PORTAL_URL%
echo ############################################################
echo.
pause
exit /b %EXITCODE%
