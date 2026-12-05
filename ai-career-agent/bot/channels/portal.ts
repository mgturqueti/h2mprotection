import {
  defineChannel,
  GET,
  POST,
  localDev,
} from "@grok/agent-sdk/channels";
import * as z from "zod/v4";
import {
  telegramEnvStatus,
  writeTelegramEnv,
} from "../lib/local-env.js";
import {
  ensureDefaults,
  listApplications,
  listPendingJobs,
  saveProfile,
} from "../lib/store.js";
import { telegramConfigured } from "../lib/telegram.js";

function portalHtml(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AI Career Agent — Portal local</title>
  <style>
    :root {
      --bg: #0f1419;
      --card: #1a222c;
      --text: #e7ecf1;
      --muted: #9aa7b5;
      --accent: #3d9cf0;
      --ok: #3ecf8e;
      --warn: #f0b429;
      --border: #2a3542;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; font-family: "Segoe UI", system-ui, sans-serif;
      background: radial-gradient(1200px 600px at 10% -10%, #1b2a3d, var(--bg));
      color: var(--text); min-height: 100vh; padding: 24px;
    }
    main { max-width: 880px; margin: 0 auto; }
    h1 { font-size: 1.6rem; margin: 0 0 4px; }
    .sub { color: var(--muted); margin-bottom: 24px; }
    section {
      background: var(--card); border: 1px solid var(--border);
      border-radius: 12px; padding: 18px 20px; margin-bottom: 16px;
    }
    h2 { font-size: 1.05rem; margin: 0 0 12px; }
    label { display: block; font-size: 0.85rem; color: var(--muted); margin: 10px 0 4px; }
    input {
      width: 100%; padding: 10px 12px; border-radius: 8px;
      border: 1px solid var(--border); background: #10161d; color: var(--text);
    }
    button {
      margin-top: 14px; margin-right: 8px; padding: 10px 16px; border: 0;
      border-radius: 8px; background: var(--accent); color: #041018;
      font-weight: 600; cursor: pointer;
    }
    button.secondary { background: #2c3848; color: var(--text); }
    .row { display: flex; flex-wrap: wrap; gap: 12px; }
    .pill {
      display: inline-block; padding: 4px 10px; border-radius: 999px;
      background: #243041; color: var(--muted); font-size: 0.8rem; margin-right: 6px;
    }
    .pill.ok { background: #163528; color: var(--ok); }
    .pill.warn { background: #3a2e12; color: var(--warn); }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { color: var(--muted); font-weight: 500; }
    a { color: var(--accent); }
    #msg { margin-top: 10px; color: var(--ok); min-height: 1.2em; }
    #msg.err { color: #ff7b7b; }
    code { background: #10161d; padding: 2px 6px; border-radius: 4px; }
    .hint { font-size: 0.85rem; color: var(--muted); margin-top: 8px; line-height: 1.4; }
  </style>
</head>
<body>
<main>
  <h1>AI Career Agent</h1>
  <p class="sub">Portal local (só neste PC). Playground do chat:
    <a href="/ai-career-agent/playground">/playground</a>
  </p>

  <section>
    <h2>Status</h2>
    <div id="status">Carregando…</div>
  </section>

  <section>
    <h2>Vagas pendentes</h2>
    <button type="button" class="secondary" id="btnSearch">Buscar vagas agora</button>
    <button type="button" class="secondary" id="btnRefresh">Atualizar lista</button>
    <div id="jobs" class="hint">Carregando…</div>
  </section>

  <section>
    <h2>Configurar Telegram (grava só em <code>.env</code> local)</h2>
    <form id="tgForm">
      <label for="botToken">TELEGRAM_BOT_TOKEN (do @BotFather)</label>
      <input id="botToken" name="botToken" type="password" autocomplete="off" placeholder="deixe em branco para nao alterar" />
      <label for="webhookSecret">TELEGRAM_WEBHOOK_SECRET (secret_token do setWebhook)</label>
      <input id="webhookSecret" name="webhookSecret" type="password" autocomplete="off" placeholder="A-Z a-z 0-9 _ -" />
      <label for="chatId">Chat ID do Telegram (opcional; /start no bot tambem grava)</label>
      <input id="chatId" name="chatId" type="text" autocomplete="off" placeholder="ex.: 123456789" />
      <button type="submit">Salvar localmente</button>
    </form>
    <p class="hint">
      Depois use <code>setup-telegram.bat</code> / ngrok e rode setWebhook apontando para<br/>
      <code>https://SEU-NGROK/ai-career-agent/v1/channels/telegram/webhook</code>
      — veja INSTALL.md.
    </p>
    <div id="msg"></div>
  </section>
</main>
<script>
async function loadStatus() {
  const r = await fetch('status');
  const d = await r.json();
  const el = document.getElementById('status');
  el.innerHTML = [
    '<span class="pill ' + (d.telegram.botToken.configured ? 'ok' : 'warn') + '">Bot token ' + d.telegram.botToken.hint + '</span>',
    '<span class="pill ' + (d.telegram.webhookSecret.configured ? 'ok' : 'warn') + '">Webhook secret ' + d.telegram.webhookSecret.hint + '</span>',
    '<span class="pill">Chat ID: ' + (d.chatId || '(ainda nao)') + '</span>',
    '<span class="pill">Pendentes: ' + d.pendingCount + '</span>',
    '<span class="pill">Candidaturas: ' + d.applicationsCount + '</span>',
    '<div class="hint" style="margin-top:10px">Arquivo .env: <code>' + d.envPath + '</code></div>'
  ].join(' ');
}

async function loadJobs() {
  const r = await fetch('jobs');
  const d = await r.json();
  const el = document.getElementById('jobs');
  if (!d.jobs || !d.jobs.length) {
    el.innerHTML = '<p class="hint">Nenhuma vaga pendente. Clique em “Buscar vagas agora”.</p>';
    return;
  }
  el.innerHTML = '<table><thead><tr><th>Track</th><th>Vaga</th><th>Salario</th><th>Link</th><th>ID</th></tr></thead><tbody>' +
    d.jobs.map(j => '<tr><td>' + j.track + '</td><td><b>' + escapeHtml(j.title) + '</b><br/><span class="hint">' + escapeHtml(j.company) + ' · ' + escapeHtml(j.location) + '</span></td><td>' +
      (j.baseSalaryUsd != null ? ('US$ ' + j.baseSalaryUsd) : '—') + '</td><td>' +
      (j.url ? ('<a href="' + escapeHtml(j.url) + '" target="_blank" rel="noopener">abrir</a>') : '—') +
      '</td><td><code>' + j.id + '</code></td></tr>').join('') +
    '</tbody></table>';
}

function escapeHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function setMsg(text, err) {
  const m = document.getElementById('msg');
  m.textContent = text || '';
  m.className = err ? 'err' : '';
}

document.getElementById('btnRefresh').onclick = () => { loadStatus(); loadJobs(); };
document.getElementById('btnSearch').onclick = async () => {
  setMsg('Buscando…');
  const r = await fetch('search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  const d = await r.json();
  if (!r.ok || d.ok === false) { setMsg(d.error || 'Falha na busca', true); return; }
  setMsg('Busca ok: ' + (d.count ?? 0) + ' vagas (' + (d.source || '') + ')');
  await loadStatus();
  await loadJobs();
};

document.getElementById('tgForm').onsubmit = async (e) => {
  e.preventDefault();
  setMsg('Salvando…');
  const body = {
    botToken: document.getElementById('botToken').value,
    webhookSecret: document.getElementById('webhookSecret').value,
    chatId: document.getElementById('chatId').value,
  };
  const r = await fetch('telegram-config', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const d = await r.json();
  if (!r.ok || d.ok === false) { setMsg(d.error || 'Falha ao salvar', true); return; }
  document.getElementById('botToken').value = '';
  document.getElementById('webhookSecret').value = '';
  setMsg('Salvo em ' + d.path + (d.chatId ? ' · chatId atualizado' : ''));
  await loadStatus();
};

loadStatus();
loadJobs();
</script>
</body>
</html>`;
}

export default defineChannel({
  auth: [localDev()],
  routes: [
    GET("/", {
      description: "Portal local HTML (status, vagas, Telegram)",
      querySchema: z.object({}),
      handler: async () =>
        new Response(portalHtml(), {
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
    }),
    GET("/status", {
      description: "Status mascarado do Telegram + contagens",
      querySchema: z.object({}),
      handler: async (_req, { host }) => {
        await ensureDefaults(host.kv);
        const profile = await ensureDefaults(host.kv);
        const pending = await listPendingJobs(host.kv);
        const apps = await listApplications(host.kv);
        const telegram = await telegramEnvStatus();
        return Response.json({
          telegram,
          runtimeTokenConfigured: telegramConfigured(),
          chatId: profile.telegramChatId ?? null,
          pendingCount: pending.length,
          applicationsCount: apps.length,
          envPath: telegram.envPath,
          candidate: profile.candidate.name,
        });
      },
    }),
    GET("/jobs", {
      description: "Lista vagas pendentes",
      querySchema: z.object({}),
      handler: async (_req, { host }) => {
        const jobs = await listPendingJobs(host.kv);
        return Response.json({
          count: jobs.length,
          jobs: jobs.map((j) => ({
            id: j.id,
            track: j.track,
            title: j.title,
            company: j.company,
            location: j.location,
            remote: j.remote,
            baseSalaryUsd: j.baseSalaryUsd,
            url: j.url,
            source: j.source,
          })),
        });
      },
    }),
    POST("/search", {
      description: "Dispara search_jobs e devolve resumo",
      bodySchema: z.object({
        track: z.enum(["sales", "it"]).optional(),
        query: z.string().optional(),
      }),
      handler: async (_req, { body, callTool }) => {
        const result = await callTool("search_jobs", body ?? {});
        if (result.isError) {
          return Response.json(
            { ok: false, error: "search_jobs falhou", detail: result.result },
            { status: 500 },
          );
        }
        const payload = result.result as {
          count?: number;
          source?: string;
          note?: string | null;
        };
        return Response.json({
          ok: true,
          count: payload?.count ?? 0,
          source: payload?.source,
          note: payload?.note ?? null,
        });
      },
    }),
    POST("/telegram-config", {
      description: "Grava token/secret em .env local e opcionalmente chatId",
      bodySchema: z.object({
        botToken: z.string().optional(),
        webhookSecret: z.string().optional(),
        chatId: z.string().optional(),
      }),
      handler: async (_req, { body, host }) => {
        const written = await writeTelegramEnv({
          botToken: body.botToken,
          webhookSecret: body.webhookSecret,
        });
        if (!written.ok) {
          return Response.json(
            { ok: false, error: written.error },
            { status: 400 },
          );
        }
        let chatId: string | undefined;
        const rawChat = body.chatId?.trim();
        if (rawChat) {
          const profile = await saveProfile(host.kv, {
            telegramChatId: rawChat,
          });
          chatId = profile.telegramChatId;
        }
        return Response.json({
          ok: true,
          path: written.path,
          chatId: chatId ?? null,
          status: await telegramEnvStatus(),
        });
      },
    }),
  ],
});
