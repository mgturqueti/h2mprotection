# AI Career Agent — instalação local (Windows)

Portal + playground no **seu PC**. Telegram é opcional para só buscar vagas.

## Links locais (porta 3847)

| Tela | URL |
| --- | --- |
| Playground (chat) | http://127.0.0.1:3847/ai-career-agent/playground |
| **Portal** (etapas + Telegram) | http://127.0.0.1:3847/ai-career-agent/v1/channels/portal/ |

---

## 5 passos — Windows 10 (Node 22)

1. Instale **Node.js 22 LTS** (https://nodejs.org, **Add to PATH**) e abra um Prompt **novo**.  
2. Extraia o ZIP → pasta **`ai-career-agent`**.  
3. Dois cliques em **`start.bat`**.  
4. Faça login Cursor se pedido (se travar: `login.bat` ou API key — abaixo).  
5. Abra o **Portal** e/ou o **Playground** (links acima). No playground:  
   `Busque vagas com os filtros padrão e liste as pendentes. Não use Telegram.`

Comando que o `start.bat` usa (sempre com número da porta):

```bat
npx --yes "@grok/agent-sdk@0.7.7" dev . --web --port 3847
```

---

## Portal local (etapas em português)

Com o `start.bat` rodando, abra o Portal. O funil é separado por etapas:

1. **Currículo** — Sales / IT (`save_profile`)
2. **Perfil** — filtros + Telegram `.env`
3. **Busca** — Remotive / RemoteOK / Arbeitnow (`search_jobs`) + links Indeed/LinkedIn/…
4. **Vagas** — lista enumerada com links reais; **aprovar / recusar** cada uma (`decide_job`)
5. **Match** — depois do aceite: otimização ATS e % de match (`optimize_resume`)
6. **Aplicação automática** — enfileira candidatura (`apply_to_job`)
7. **Painel de aplicação e acompanhamento** — status, empresa, título, data, próximos passos; filtro Sales/IT (`list_applications`)

---

## Telegram de verdade (ngrok)

1. Crie o bot no [@BotFather](https://t.me/BotFather) e anote o token (**não compartilhe**).  
2. Rode **`setup-telegram.bat`** (pede token + secret e grava `.env`).  
   Ou use o formulário do Portal.  
3. Deixe **`start.bat`** aberto.  
4. Em **outro** Prompt, instale/rode [ngrok](https://ngrok.com/):  

```bat
ngrok http 3847
```

5. Copie a URL `https://….ngrok-free.app` (sem barra no final).  
6. setWebhook (no Prompt, com as variáveis do `.env` — ou substitua na mão). Exemplo:

```bat
REM Defina TOKEN e SECRET so neste Prompt (nao cole em chat)
set TELEGRAM_BOT_TOKEN=seu_token
set TELEGRAM_WEBHOOK_SECRET=seu_secret
set NGROK_HOST=abc123.ngrok-free.app

curl -sS "https://api.telegram.org/bot%TELEGRAM_BOT_TOKEN%/setWebhook" ^
  -H "content-type: application/json" ^
  -d "{\"url\":\"https://%NGROK_HOST%/ai-career-agent/v1/channels/telegram/webhook\",\"secret_token\":\"%TELEGRAM_WEBHOOK_SECRET%\",\"allowed_updates\":[\"message\",\"callback_query\"]}"
```

7. No Telegram: abra o bot → **`/start`** (grava o chat id).  
8. Peça `buscar` ou use o Portal → “Buscar vagas agora”; cartões podem ir ao Telegram se o token estiver ok.

Webhook path fixo:

`https://<ngrok-host>/ai-career-agent/v1/channels/telegram/webhook`

---

## Login Cursor travou

1. Ctrl+C  
2. https://cursor.com/dashboard → Integrations / API Keys → criar key  
3. `npx --yes "@grok/agent-sdk@0.7.7" login --api-key SUA_CHAVE`  
4. `start.bat` de novo  

Ou use **`login.bat`**.

---

## Mac / Linux

```bash
chmod +x start.sh setup-telegram.sh
./start.sh
# outro terminal:
./setup-telegram.sh
ngrok http 3847
```

---

## Problemas comuns

| Problema | Solução |
| --- | --- |
| `--port` argument missing | Atualize o ZIP; comando deve ter `--port 3847` |
| `set ""PORTAL_URL` / parse errors no start.bat | ZIP antigo com UTF-8/aspas quebradas. Use o ZIP novo: `start.bat` ASCII+CRLF, sem DelayedExpansion |
| `Channel modules must default-export defineChannel` | Só `bot/channels/*.ts` são channels. HTML/helpers ficam em `bot/lib/` (ex.: `portal-page.ts`) |
| Servidor sobe e cai na hora | Rode `npx --yes "@grok/agent-sdk@0.7.7" validate` — o `start.bat` agora valida antes de subir |
| Janela “trava” ao clicar | Console QuickEdit — não clique na janela; `start.bat` tenta desligar QuickEdit |
| Porta 3847 em uso | Feche a outra janela do `start.bat` |
| Portal 401 / blocked | Só funciona em `127.0.0.1` (localDev) |
| ngrok sem HTTPS no Telegram | Use a URL `https://` do ngrok |
| Token no Git | Não — `.env` está no `.gitignore` |

## Segurança

ZIP e Git **sem** secrets. `.env` fica só na sua máquina.
