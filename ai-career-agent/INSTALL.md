# AI Career Agent — instalação local (Windows em primeiro lugar)

Este pacote roda o agente **no seu PC**, com playground em
`http://127.0.0.1:3847/ai-career-agent/playground`.
**Não** precisa do Deployed Agents / Automations na nuvem.

**Telegram é opcional.** Busca de vagas no playground funciona sem token.

---

## 5 passos que DEVEM funcionar no Windows 10 (depois do Node 22)

1. Instale **Node.js 22 LTS** em https://nodejs.org  
   - Marque **“Add to PATH”**  
   - Feche **todas** as janelas do Prompt/PowerShell/Explorer e abra de novo  
   - Confira: `node -v` mostra `v22.…`
2. Baixe e **extraia** o ZIP (botão direito → Extrair tudo).  
   Entre na pasta **`ai-career-agent`** (onde estão `start.bat` e `INSTALL.md`).
3. Dê **dois cliques** em **`start.bat`**.  
   - Espere `[2/4] npm install` (1–3 min na 1ª vez)  
   - Em `[3/4]` o navegador deve abrir para login Cursor — **termine o login**  
   - Se travar mais de 2 min: veja **Login travou** abaixo, depois rode `start.bat` de novo
4. Quando aparecer o bloco grande **ABRA ESTE LINK**, o playground é sempre:  
   **http://127.0.0.1:3847/ai-career-agent/playground**  
   (o script também tenta abrir sozinho; se não abrir, cole esse link no Edge/Chrome)
5. No playground, envie:  
   `Busque vagas com os filtros padrão e liste as pendentes. Não use Telegram.`

Deixe a janela preta do `start.bat` **aberta** enquanto usar. Para parar: Ctrl+C ou feche a janela.

---

## Login travou / navegador não abre

O `login` do Agent SDK abre o browser e espera você terminar. Se não abrir ou ficar “waiting”:

1. Ctrl+C no Prompt  
2. Abra https://cursor.com/dashboard → **Integrations / API Keys** → crie uma key  
3. No Prompt, **dentro** da pasta `ai-career-agent`:

```bat
npx --yes "@grok/agent-sdk@0.7.7" login --api-key SUA_CHAVE
```

4. Rode `start.bat` de novo  

Ou use o atalho **`login.bat`** (tenta o browser de novo e mostra a mesma alternativa).

**Nunca** cole a API key no Telegram, WhatsApp, GitHub ou chat do agente.

---

## Mac / Linux

```bash
chmod +x start.sh
./start.sh
```

Mesmo link do playground: `http://127.0.0.1:3847/ai-career-agent/playground`

---

## Telegram (opcional, depois)

Só se quiser o bot no celular. No Prompt **antes** do `start.bat`:

```bat
set TELEGRAM_BOT_TOKEN=cole-o-token-aqui
set TELEGRAM_WEBHOOK_SECRET=um-segredo-longo-sem-espacos
```

Webhook público ainda exige túnel. Sem túnel, use só o playground.

---

## Problemas comuns

| Problema | Solução |
| --- | --- |
| `node` não encontrado | Node 22 + PATH + **novo** Prompt |
| `npm install` falhou | Internet; apague `node_modules` e rode `start.bat` de novo |
| Login espera para sempre | API key (seção acima) + `login --api-key` |
| Página não abre | Cole `http://127.0.0.1:3847/ai-career-agent/playground` |
| Porta em uso | Feche outro `start.bat` / Node que esteja usando a porta **3847** |
| `Option '--port' argument missing` | Atualize o ZIP / `start.bat` — o comando deve ser `dev . --web --port 3847` (com o número) |
| “TELEGRAM_BOT_TOKEN ausente” | Normal sem Telegram — ignore no modo playground |

---

## Segurança

- Este ZIP **não** traz secrets.  
- Não grave tokens em arquivos commitados.  
- `.env` / `.env.*` estão no `.gitignore` (exceto `.env.example` vazio de dicas).

## Código

https://github.com/mgturqueti/h2mprotection/tree/main/ai-career-agent
