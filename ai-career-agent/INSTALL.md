# AI Career Agent — instalação local (iniciante)

Este pacote roda o agente **no seu computador**, com playground local.
Não precisa da equipe do Cursor / Deployed Agents na nuvem.

## O que você precisa

1. **Node.js 22.13 ou mais novo** (nunca use Bun)
   - Windows / Mac: baixe em https://nodejs.org (versão LTS 22+)
   - Confira no terminal: `node -v` → deve mostrar `v22.…`
2. Conexão à internet **só na primeira vez** (`npm install` e o `npx` do Agent SDK)
3. Conta Cursor (para o chat com o modelo): rode `login` uma vez (passo abaixo)

**Telegram é opcional.** Para só buscar vagas no playground local, **não** precisa de `TELEGRAM_BOT_TOKEN`.

## Instalação rápida (recomendado)

### Windows

1. Extraia o ZIP
2. Entre na pasta `ai-career-agent`
3. Dê dois cliques em **`start.bat`**
4. Espere o `npm install` (primeira vez demora)
5. O navegador deve abrir o playground. Se não abrir, use o link que aparecer no terminal (geralmente algo como `http://127.0.0.1:…`)

### Mac / Linux

1. Extraia o ZIP
2. Abra o Terminal na pasta `ai-career-agent`
3. Rode:

```bash
chmod +x start.sh
./start.sh
```

Ou dê dois cliques em `start.sh` se o sistema permitir scripts.

## Passo a passo manual

No terminal, dentro de `ai-career-agent`:

```bash
npm install
npx --yes "@grok/agent-sdk@0.7.7" login
npx --yes "@grok/agent-sdk@0.7.7" dev . --web
```

- `login` grava credencial Cursor na sua máquina (não vai para o GitHub).
- `dev . --web` sobe o servidor e tenta abrir o playground.

Teste no playground:

> Busque vagas com os filtros padrão e liste as pendentes. Não use Telegram.

Você deve ver vagas (às vezes do catálogo local de fallback). Para aprovar: `aprovo <jobId>`.

## Telegram (opcional, depois)

Só se quiser o bot no celular:

1. Crie um bot com o [@BotFather](https://t.me/BotFather) e guarde o token (**não cole em chat / GitHub**).
2. No Mac/Linux (mesma janela do terminal, antes do `dev`):

```bash
export TELEGRAM_BOT_TOKEN='cole-o-token-aqui'
export TELEGRAM_WEBHOOK_SECRET='um-segredo-longo-sem-espacos'
```

No Windows (`cmd`), antes do `start.bat`:

```bat
set TELEGRAM_BOT_TOKEN=cole-o-token-aqui
set TELEGRAM_WEBHOOK_SECRET=um-segredo-longo-sem-espacos
```

3. Para webhook público local você ainda precisa de um túnel (ex.: Cloudflare Tunnel). Sem túnel, use só o playground no navegador.

## Problemas comuns

| Problema | O que fazer |
| --- | --- |
| `node` não encontrado | Instale Node 22+ e abra um **novo** terminal |
| `npm install` falha | Confira internet; apague a pasta `node_modules` e tente de novo |
| Playground pede login / modelo | Rode `npx --yes "@grok/agent-sdk@0.7.7" login` |
| “TELEGRAM_BOT_TOKEN ausente” | Normal no modo só-playground; ignore ou configure o opcional acima |
| Porta em uso | Feche outro `dev`/`serve` ou use `npx --yes "@grok/agent-sdk@0.7.7" dev . --web --port 3010` |

## Segurança

- **Não** coloque tokens em arquivos do projeto (nada de commit de `.env` com segredo).
- A pasta `.env` / `.env.*` já está no `.gitignore`.
- Este ZIP **não** contém secrets.

## Código-fonte

Repositório: https://github.com/mgturqueti/h2mprotection  
Pasta do agente: `ai-career-agent/` (branch `main`)
