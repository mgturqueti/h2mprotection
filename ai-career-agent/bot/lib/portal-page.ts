/** Local career portal HTML (pt-BR staged flow). */
export function portalHtml(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AI Career Agent — Portal</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --ink: #102433;
      --ink-soft: #3a5366;
      --sea: #0f6e6c;
      --sea-deep: #0a4f4e;
      --sand: #d9c4a5;
      --mist: rgba(16, 36, 51, 0.08);
      --line: rgba(16, 36, 51, 0.14);
      --ok: #1f7a4c;
      --warn: #9a5b12;
      --bad: #a33b3b;
      --surface: rgba(255, 252, 247, 0.78);
      --shadow: 0 18px 50px rgba(16, 36, 51, 0.08);
      --radius: 18px;
      --font-display: "Bricolage Grotesque", Georgia, serif;
      --font-body: "Figtree", system-ui, sans-serif;
    }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      color: var(--ink);
      font-family: var(--font-body);
      background:
        radial-gradient(1200px 700px at 85% -10%, rgba(15, 110, 108, 0.22), transparent 55%),
        radial-gradient(900px 500px at -10% 20%, rgba(217, 196, 165, 0.45), transparent 50%),
        linear-gradient(165deg, #eef5f7 0%, #f7f1e8 42%, #e7eef2 100%);
      min-height: 100vh;
    }
    body::before {
      content: "";
      position: fixed;
      inset: 0;
      pointer-events: none;
      opacity: 0.35;
      background-image:
        linear-gradient(rgba(16,36,51,0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(16,36,51,0.03) 1px, transparent 1px);
      background-size: 48px 48px;
      mask-image: radial-gradient(ellipse at center, black 30%, transparent 75%);
    }
    a { color: var(--sea-deep); }
    .wrap { width: min(1080px, calc(100% - 2rem)); margin: 0 auto; position: relative; }
    .hero {
      min-height: 92vh;
      display: grid;
      align-content: end;
      padding: 2.5rem 0 3.5rem;
      position: relative;
      overflow: hidden;
    }
    .hero-visual {
      position: absolute;
      inset: 8% 0 auto auto;
      width: min(52vw, 560px);
      height: min(58vh, 420px);
      border-radius: 40% 60% 55% 45% / 45% 40% 60% 55%;
      background:
        linear-gradient(135deg, rgba(15,110,108,0.55), rgba(16,36,51,0.35)),
        url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cpath fill='%23ffffff' fill-opacity='0.08' d='M0 80h160M80 0v160'/%3E%3C/svg%3E");
      filter: blur(0.2px);
      animation: drift 14s ease-in-out infinite alternate;
      box-shadow: var(--shadow);
    }
    @keyframes drift {
      from { transform: translate(-4%, 0) rotate(-2deg) scale(1); }
      to { transform: translate(2%, 4%) rotate(3deg) scale(1.04); }
    }
    @keyframes rise {
      from { opacity: 0; transform: translateY(18px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .brand {
      font-family: var(--font-display);
      font-weight: 800;
      font-size: clamp(2.8rem, 8vw, 5.4rem);
      line-height: 0.92;
      letter-spacing: -0.04em;
      margin: 0 0 1rem;
      max-width: 11ch;
      animation: rise 0.8s ease both;
    }
    .brand span { color: var(--sea); }
    .lede {
      font-size: 1.15rem;
      color: var(--ink-soft);
      max-width: 36ch;
      margin: 0 0 1.75rem;
      animation: rise 0.9s 0.08s ease both;
    }
    .cta-row {
      display: flex; flex-wrap: wrap; gap: 0.75rem;
      animation: rise 1s 0.14s ease both;
    }
    .btn {
      appearance: none; border: 0; cursor: pointer;
      font-family: var(--font-body); font-weight: 700;
      font-size: 0.95rem; padding: 0.85rem 1.25rem;
      border-radius: 999px; transition: transform 0.18s ease, background 0.18s ease, color 0.18s ease;
    }
    .btn:hover { transform: translateY(-1px); }
    .btn:active { transform: translateY(0); }
    .btn-primary { background: var(--ink); color: #f7f4ef; }
    .btn-primary:hover { background: var(--sea-deep); }
    .btn-ghost {
      background: transparent; color: var(--ink);
      box-shadow: inset 0 0 0 1.5px var(--line);
    }
    .btn-ok { background: var(--sea); color: #f4fffe; }
    .btn-bad { background: transparent; color: var(--bad); box-shadow: inset 0 0 0 1.5px rgba(163,59,59,0.35); }
    .btn-sm { padding: 0.55rem 0.9rem; font-size: 0.85rem; }
    .btn[disabled] { opacity: 0.5; cursor: not-allowed; transform: none; }

    .stage-nav {
      position: sticky; top: 0; z-index: 20;
      backdrop-filter: blur(14px);
      background: rgba(238, 245, 247, 0.82);
      border-bottom: 1px solid var(--line);
      margin: 0 -1rem; padding: 0.65rem 1rem;
    }
    .stage-nav-inner {
      display: flex; gap: 0.35rem; overflow-x: auto;
      scrollbar-width: none;
    }
    .stage-nav-inner::-webkit-scrollbar { display: none; }
    .stage-link {
      flex: 0 0 auto; text-decoration: none; color: var(--ink-soft);
      font-size: 0.82rem; font-weight: 600; padding: 0.55rem 0.85rem;
      border-radius: 999px; white-space: nowrap;
    }
    .stage-link.active, .stage-link:hover {
      color: var(--ink); background: rgba(15,110,108,0.12);
    }

    section.stage {
      padding: 3.25rem 0 1rem;
      border-top: 1px solid var(--line);
      animation: rise 0.6s ease both;
    }
    .stage-kicker {
      font-size: 0.78rem; font-weight: 700; letter-spacing: 0.12em;
      text-transform: uppercase; color: var(--sea); margin: 0 0 0.55rem;
    }
    .stage h2 {
      font-family: var(--font-display);
      font-size: clamp(1.7rem, 3.5vw, 2.35rem);
      letter-spacing: -0.03em; margin: 0 0 0.55rem; line-height: 1.1;
    }
    .stage-lead { color: var(--ink-soft); margin: 0 0 1.5rem; max-width: 54ch; }

    .panel {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      padding: 1.15rem 1.2rem;
      box-shadow: var(--shadow);
    }
    .grid-2 { display: grid; gap: 1rem; }
    @media (min-width: 820px) {
      .grid-2 { grid-template-columns: 1fr 1fr; }
    }
    label { display: block; font-size: 0.82rem; font-weight: 600; color: var(--ink-soft); margin: 0.7rem 0 0.35rem; }
    input, textarea, select {
      width: 100%; font: inherit; color: var(--ink);
      background: rgba(255,255,255,0.72);
      border: 1px solid var(--line); border-radius: 12px;
      padding: 0.7rem 0.85rem;
    }
    textarea { min-height: 140px; resize: vertical; }
    .hint { color: var(--ink-soft); font-size: 0.88rem; line-height: 1.45; }
    .toast {
      position: fixed; right: 1rem; bottom: 1rem; z-index: 50;
      max-width: min(420px, calc(100% - 2rem));
      background: var(--ink); color: #f4f7f8; padding: 0.85rem 1rem;
      border-radius: 14px; box-shadow: var(--shadow);
      transform: translateY(120%); opacity: 0;
      transition: transform 0.25s ease, opacity 0.25s ease;
    }
    .toast.show { transform: translateY(0); opacity: 1; }
    .toast.err { background: #5c1f1f; }

    .job-list { display: grid; gap: 0.85rem; }
    .job {
      display: grid; gap: 0.65rem;
      padding: 1rem 1.05rem;
      border-radius: 16px;
      background: rgba(255,255,255,0.65);
      border: 1px solid var(--line);
      transition: border-color 0.2s ease, transform 0.2s ease;
    }
    .job:hover { border-color: rgba(15,110,108,0.4); transform: translateY(-1px); }
    .job-top { display: flex; flex-wrap: wrap; gap: 0.5rem 0.85rem; align-items: baseline; justify-content: space-between; }
    .job-title { font-family: var(--font-display); font-size: 1.15rem; margin: 0; letter-spacing: -0.02em; }
    .meta { color: var(--ink-soft); font-size: 0.9rem; }
    .tags { display: flex; flex-wrap: wrap; gap: 0.35rem; }
    .tag {
      font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em;
      text-transform: uppercase; padding: 0.28rem 0.55rem;
      border-radius: 999px; background: rgba(15,110,108,0.1); color: var(--sea-deep);
    }
    .tag.demo { background: rgba(154,91,18,0.12); color: var(--warn); }
    .tag.sales { background: rgba(16,36,51,0.08); }
    .tag.it { background: rgba(15,110,108,0.14); }
    .actions { display: flex; flex-wrap: wrap; gap: 0.45rem; }
    .match-bar {
      height: 10px; border-radius: 999px; background: rgba(16,36,51,0.08);
      overflow: hidden; margin-top: 0.45rem;
    }
    .match-bar > i {
      display: block; height: 100%; width: 0;
      background: linear-gradient(90deg, var(--sea), #1aa39a);
      transition: width 0.6s ease;
    }
    .board-links { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem; }
    .board-links a {
      text-decoration: none; font-weight: 600; font-size: 0.86rem;
      padding: 0.45rem 0.75rem; border-radius: 999px;
      background: rgba(16,36,51,0.06); color: var(--ink);
    }
    .toolbar { display: flex; flex-wrap: wrap; gap: 0.55rem; margin-bottom: 1rem; align-items: center; }
    .empty {
      padding: 1.4rem 1rem; border: 1px dashed var(--line);
      border-radius: 16px; color: var(--ink-soft); text-align: center;
    }
    table.panel-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    table.panel-table th, table.panel-table td {
      text-align: left; padding: 0.7rem 0.45rem; border-bottom: 1px solid var(--line); vertical-align: top;
    }
    table.panel-table th { color: var(--ink-soft); font-weight: 600; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.06em; }
    .filters { display: flex; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 0.85rem; }
    .chip {
      border: 0; cursor: pointer; font: inherit; font-weight: 600; font-size: 0.82rem;
      padding: 0.4rem 0.75rem; border-radius: 999px;
      background: rgba(16,36,51,0.06); color: var(--ink-soft);
    }
    .chip.on { background: var(--ink); color: #f6f8f9; }
    .status-pill {
      display: inline-block; font-size: 0.75rem; font-weight: 700;
      padding: 0.25rem 0.55rem; border-radius: 999px;
      background: rgba(15,110,108,0.12); color: var(--sea-deep);
      text-transform: uppercase; letter-spacing: 0.04em;
    }
    footer.site {
      margin: 3rem 0 2rem; color: var(--ink-soft); font-size: 0.85rem;
      border-top: 1px solid var(--line); padding-top: 1rem;
    }
    code { font-size: 0.85em; background: rgba(16,36,51,0.06); padding: 0.1rem 0.35rem; border-radius: 6px; }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="hero" id="topo">
      <div class="hero-visual" aria-hidden="true"></div>
      <p class="stage-kicker">PETER · Davenport / Orlando · Sales + IT</p>
      <h1 class="brand">AI Career <span>Agent</span></h1>
      <p class="lede">Fluxo claro: vagas reais → aprovação → match ATS → aplicação → acompanhamento.</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="#vagas">Ir para Vagas</a>
        <a class="btn btn-ghost" href="#painel">Painel de aplicação</a>
      </div>
    </header>

    <nav class="stage-nav" aria-label="Etapas">
      <div class="stage-nav-inner">
        <a class="stage-link" href="#curriculo">1. Currículo</a>
        <a class="stage-link" href="#perfil">2. Perfil</a>
        <a class="stage-link" href="#busca">3. Busca</a>
        <a class="stage-link" href="#vagas">4. Vagas</a>
        <a class="stage-link" href="#match">5. Match</a>
        <a class="stage-link" href="#aplicacao">6. Aplicação</a>
        <a class="stage-link" href="#painel">7. Painel</a>
      </div>
    </nav>

    <section class="stage" id="curriculo">
      <p class="stage-kicker">Etapa 1</p>
      <h2>Currículo</h2>
      <p class="stage-lead">Dois blobs (Sales e IT). Salvos via <code>save_profile</code> no host.kv.</p>
      <div class="grid-2">
        <div class="panel">
          <label for="resumeSales">Sales (markdown/texto)</label>
          <textarea id="resumeSales" placeholder="Cole o currículo Sales…"></textarea>
        </div>
        <div class="panel">
          <label for="resumeIt">IT / Desktop Support</label>
          <textarea id="resumeIt" placeholder="Cole o currículo IT…"></textarea>
        </div>
      </div>
      <div class="toolbar" style="margin-top:1rem">
        <button type="button" class="btn btn-primary" id="btnSaveResumes">Salvar currículos</button>
      </div>
    </section>

    <section class="stage" id="perfil">
      <p class="stage-kicker">Etapa 2</p>
      <h2>Perfil e filtros</h2>
      <p class="stage-lead">Full-time, salário mínimo, Davenport/FL + remoto. Telegram opcional.</p>
      <div class="panel">
        <div class="grid-2">
          <div>
            <label for="city">Cidade</label>
            <input id="city" />
            <label for="state">Estado</label>
            <input id="state" />
            <label for="radius">Raio (milhas)</label>
            <input id="radius" type="number" min="1" />
          </div>
          <div>
            <label for="minSalary">Salário base mínimo (USD/ano)</label>
            <input id="minSalary" type="number" min="1" />
            <label for="includeRemote">Remoto</label>
            <select id="includeRemote">
              <option value="true">Incluir remoto</option>
              <option value="false">Só local</option>
            </select>
            <label for="chatId">Telegram chat ID (opcional)</label>
            <input id="chatId" placeholder="ex.: 123456789" />
          </div>
        </div>
        <div class="toolbar" style="margin-top:1rem">
          <button type="button" class="btn btn-primary" id="btnSaveProfile">Salvar perfil</button>
        </div>
      </div>
      <div class="panel" style="margin-top:1rem">
        <h3 style="margin:0 0 0.5rem;font-family:var(--font-display)">Telegram local</h3>
        <p class="hint">Grava só em <code>.env</code> deste PC. Depois: setup-telegram + ngrok.</p>
        <label for="botToken">TELEGRAM_BOT_TOKEN</label>
        <input id="botToken" type="password" autocomplete="off" placeholder="deixe em branco para não alterar" />
        <label for="webhookSecret">TELEGRAM_WEBHOOK_SECRET</label>
        <input id="webhookSecret" type="password" autocomplete="off" />
        <div class="toolbar" style="margin-top:0.75rem">
          <button type="button" class="btn btn-ghost" id="btnSaveTelegram">Salvar .env Telegram</button>
        </div>
        <div id="tgStatus" class="hint" style="margin-top:0.5rem"></div>
      </div>
    </section>

    <section class="stage" id="busca">
      <p class="stage-kicker">Etapa 3</p>
      <h2>Busca ao vivo</h2>
      <p class="stage-lead">Remotive + RemoteOK + Arbeitnow. Indeed/LinkedIn/etc. abrem como buscas reais (sem API pública).</p>
      <div class="panel">
        <div class="toolbar">
          <select id="searchTrack">
            <option value="">Sales + IT</option>
            <option value="sales">Só Sales</option>
            <option value="it">Só IT</option>
          </select>
          <input id="searchQuery" placeholder="query opcional (ex.: account manager)" style="max-width:280px" />
          <button type="button" class="btn btn-primary" id="btnSearch">Buscar vagas</button>
        </div>
        <div id="searchMeta" class="hint">Nenhuma busca ainda nesta sessão.</div>
        <div id="boardLinks" class="board-links"></div>
      </div>
    </section>

    <section class="stage" id="vagas">
      <p class="stage-kicker">Etapa 4 · gate</p>
      <h2>Vagas</h2>
      <p class="stage-lead">Lista enumerada com links reais. Aprove ou recuse cada uma (<code>decide_job</code>). Só aprovadas avançam.</p>
      <div class="toolbar">
        <button type="button" class="btn btn-ghost" id="btnRefreshJobs">Atualizar lista</button>
        <span id="pendingCount" class="hint"></span>
      </div>
      <div id="pendingJobs" class="job-list"></div>
    </section>

    <section class="stage" id="match">
      <p class="stage-kicker">Etapa 5 · após aceite</p>
      <h2>Match ATS</h2>
      <p class="stage-lead">Otimiza o currículo (Sales/IT) e em seguida dispara auto-apply. Aprovar na etapa Vagas já roda Match + Apply.</p>
      <div id="approvedJobs" class="job-list"></div>
    </section>

    <section class="stage" id="aplicacao">
      <p class="stage-kicker">Etapa 6</p>
      <h2>Aplicação automática</h2>
      <p class="stage-lead">Após aprovar, o portal otimiza o ATS e chama <code>apply_to_job</code> sozinho (auto-tentativa). Sem “aplique manualmente” como caminho feliz.</p>
      <div id="applyQueue" class="job-list"></div>
    </section>

    <section class="stage" id="painel">
      <p class="stage-kicker">Etapa 7</p>
      <h2>Painel de aplicação e acompanhamento</h2>
      <p class="stage-lead">Status, empresa, título, data e próximos passos — filtrável por Sales / IT.</p>
      <div class="filters" id="appFilters">
        <button type="button" class="chip on" data-track="">Todas</button>
        <button type="button" class="chip" data-track="sales">Sales</button>
        <button type="button" class="chip" data-track="it">IT</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btnRefreshApps">Atualizar</button>
      </div>
      <div class="panel" style="overflow-x:auto">
        <table class="panel-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Empresa</th>
              <th>Título</th>
              <th>Track</th>
              <th>Data</th>
              <th>Próximos passos</th>
            </tr>
          </thead>
          <tbody id="appsBody"></tbody>
        </table>
        <div id="appsEmpty" class="empty" hidden>Nenhuma candidatura ainda.</div>
      </div>
    </section>

    <footer class="site">
      Playground chat: <a href="/ai-career-agent/playground">/playground</a>
      · Portal local only · tools: search / list / decide / optimize / apply / list_applications
    </footer>
  </div>

  <div class="toast" id="toast" role="status"></div>

<script>
const state = {
  pending: [],
  approved: [],
  applications: [],
  matches: {}, // jobId -> optimize result
  appTrack: "",
};

function esc(s) {
  return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function toast(msg, err) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = "toast show" + (err ? " err" : "");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.classList.remove("show"); }, 4200);
}

async function api(path, opts) {
  const r = await fetch(path, opts);
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) {
    const err = d.error || d.detail || ("HTTP " + r.status);
    throw new Error(typeof err === "string" ? err : JSON.stringify(err));
  }
  return d;
}

function money(n) {
  if (n == null) return "salário n/d";
  return "US$ " + Number(n).toLocaleString("en-US");
}

function jobCard(j, mode) {
  const demo = j.source === "demo" || (j.title || "").includes("[DEMO]");
  const m = state.matches[j.id];
  let actions = "";
  if (mode === "pending") {
    actions = '<div class="actions">' +
      '<button type="button" class="btn btn-ok btn-sm" data-act="approve" data-id="' + esc(j.id) + '">Aprovar</button>' +
      '<button type="button" class="btn btn-bad btn-sm" data-act="reject" data-id="' + esc(j.id) + '">Recusar</button>' +
      '</div>';
  } else if (mode === "match") {
    const bar = m ? Math.min(100, m.matchAfter || 0) : 0;
    actions = '<div class="actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-act="optimize" data-id="' + esc(j.id) + '">' +
      (m ? "Reotimizar ATS" : "Otimizar currículo / Match") + '</button></div>' +
      (m ? ('<p class="meta">Match: <strong>' + m.matchAfter + '%</strong> (antes ' + m.matchBefore +
        '%) · alvo 95% · <code>' + esc(m.path || "") + '</code></p>' +
        '<div class="match-bar"><i style="width:' + bar + '%"></i></div>' +
        '<p class="hint">' + esc(m.note || "") + '</p>') : '');
  } else if (mode === "apply") {
    const ready = !!m;
    actions = '<div class="actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-act="apply" data-id="' + esc(j.id) + '">Aplicar agora (auto)</button></div>' +
      (ready
        ? '<p class="hint">Auto-apply com ATS match ' + m.matchAfter + '% · <code>' + esc(m.path || "") + '</code></p>'
        : '<p class="hint">Se ainda não otimizou, o auto-apply roda Match+Apply juntos.</p>');
  }
  return '<article class="job" data-id="' + esc(j.id) + '">' +
    '<div class="job-top"><h3 class="job-title">' + esc(j.title) + '</h3>' +
    '<div class="tags"><span class="tag ' + esc(j.track) + '">' + esc(j.track) + '</span>' +
    (demo ? '<span class="tag demo">demo</span>' : '<span class="tag">' + esc(j.source || "live") + '</span>') +
    '</div></div>' +
    '<p class="meta"><strong>' + esc(j.company) + '</strong> · ' + esc(j.location || "") +
    (j.remote ? " · remoto" : "") + ' · ' + money(j.baseSalaryUsd) + '</p>' +
    '<p class="meta">Link: ' + (j.url
      ? '<a href="' + esc(j.url) + '" target="_blank" rel="noopener">' + esc(j.url) + '</a>'
      : "—") + '</p>' +
    '<p class="hint">ID <code>' + esc(j.id) + '</code></p>' +
    actions + '</article>';
}

function renderJobs() {
  const pendingEl = document.getElementById("pendingJobs");
  const approvedEl = document.getElementById("approvedJobs");
  const applyEl = document.getElementById("applyQueue");
  document.getElementById("pendingCount").textContent =
    state.pending.length + " pendente(s)";

  if (!state.pending.length) {
    pendingEl.innerHTML = '<div class="empty">Nenhuma vaga pendente. Rode a busca na etapa 3.</div>';
  } else {
    pendingEl.innerHTML = state.pending.map((j, i) =>
      '<p class="hint" style="margin:0">#' + (i + 1) + '</p>' + jobCard(j, "pending")
    ).join("");
  }

  if (!state.approved.length) {
    approvedEl.innerHTML = '<div class="empty">Aprove vagas na etapa 4 para liberar o Match.</div>';
    applyEl.innerHTML = '<div class="empty">Nada aprovado ainda.</div>';
  } else {
    const appliedIds = new Set(state.applications.map((a) => a.jobId));
    approvedEl.innerHTML = state.approved.map((j) => jobCard(j, "match")).join("");
    const applyList = state.approved.filter((j) => !appliedIds.has(j.id));
    applyEl.innerHTML = applyList.length
      ? applyList.map((j) => jobCard(j, "apply")).join("")
      : '<div class="empty">Todas as aprovadas já estão no painel (ou aplique de novo pelo histórico).</div>';
  }
}

function renderApps() {
  const body = document.getElementById("appsBody");
  const empty = document.getElementById("appsEmpty");
  let apps = state.applications.slice();
  if (state.appTrack) apps = apps.filter((a) => a.track === state.appTrack);
  if (!apps.length) {
    body.innerHTML = "";
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  body.innerHTML = apps.map((a) => {
    const when = a.updatedAt || a.createdAt || "";
    const date = when ? new Date(when).toLocaleString("pt-BR") : "—";
    return "<tr>" +
      '<td><span class="status-pill">' + esc(a.status) + "</span></td>" +
      "<td>" + esc(a.company) + "</td>" +
      "<td>" + esc(a.title) + "</td>" +
      "<td>" + esc(a.track) + "</td>" +
      "<td>" + esc(date) + "</td>" +
      "<td>" + esc(a.nextSteps || "—") +
      (a.notes ? '<div class="hint">' + esc(a.notes) + "</div>" : "") +
      "</td></tr>";
  }).join("");
}

function fillProfile(p) {
  if (!p) return;
  document.getElementById("city").value = p.filters?.geo?.city || "";
  document.getElementById("state").value = p.filters?.geo?.state || "";
  document.getElementById("radius").value = p.filters?.geo?.radiusMiles || 30;
  document.getElementById("minSalary").value = p.filters?.minBaseSalaryUsd || 50000;
  document.getElementById("includeRemote").value = String(!!p.filters?.geo?.includeRemote);
  document.getElementById("chatId").value = p.telegramChatId || "";
  if (typeof p.resumeSales === "string") document.getElementById("resumeSales").value = p.resumeSales;
  if (typeof p.resumeIt === "string") document.getElementById("resumeIt").value = p.resumeIt;
}

async function loadPipeline() {
  const d = await api("pipeline");
  state.pending = d.pending || [];
  state.approved = d.approved || [];
  state.applications = d.applications || [];
  fillProfile(d.profile);
  if (d.telegram) {
    document.getElementById("tgStatus").innerHTML =
      "Bot token: <strong>" + esc(d.telegram.botToken?.hint || "?") + "</strong> · " +
      "Webhook: <strong>" + esc(d.telegram.webhookSecret?.hint || "?") + "</strong> · " +
      "env: <code>" + esc(d.envPath || "") + "</code>";
  }
  renderJobs();
  renderApps();
}

document.getElementById("btnSaveResumes").onclick = async () => {
  try {
    await api("profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        resumeSales: document.getElementById("resumeSales").value,
        resumeIt: document.getElementById("resumeIt").value,
      }),
    });
    toast("Currículos salvos");
  } catch (e) { toast(e.message, true); }
};

document.getElementById("btnSaveProfile").onclick = async () => {
  try {
    await api("profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        city: document.getElementById("city").value,
        state: document.getElementById("state").value,
        radiusMiles: Number(document.getElementById("radius").value) || undefined,
        minBaseSalaryUsd: Number(document.getElementById("minSalary").value) || undefined,
        includeRemote: document.getElementById("includeRemote").value === "true",
        telegramChatId: document.getElementById("chatId").value || undefined,
      }),
    });
    toast("Perfil atualizado");
    await loadPipeline();
  } catch (e) { toast(e.message, true); }
};

document.getElementById("btnSaveTelegram").onclick = async () => {
  try {
    const d = await api("telegram-config", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        botToken: document.getElementById("botToken").value,
        webhookSecret: document.getElementById("webhookSecret").value,
        chatId: document.getElementById("chatId").value,
      }),
    });
    document.getElementById("botToken").value = "";
    document.getElementById("webhookSecret").value = "";
    toast("Telegram salvo em " + (d.path || ".env"));
    await loadPipeline();
  } catch (e) { toast(e.message, true); }
};

document.getElementById("btnSearch").onclick = async () => {
  try {
    toast("Buscando vagas ao vivo…");
    const track = document.getElementById("searchTrack").value;
    const query = document.getElementById("searchQuery").value.trim();
    const body = {};
    if (track) body.track = track;
    if (query) body.query = query;
    const d = await api("search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const meta = document.getElementById("searchMeta");
    meta.innerHTML = "<strong>" + (d.count ?? 0) + "</strong> gravadas · ao vivo: " +
      (d.liveCount ?? "?") + " · fonte: " + esc(d.source || "") +
      (d.demo ? " · <span style='color:var(--warn)'>fallback DEMO</span>" : "") +
      (d.note ? "<br/>" + esc(d.note) : "");
    const bl = document.getElementById("boardLinks");
    bl.innerHTML = (d.boardLinks || []).map((u) =>
      '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(new URL(u).hostname.replace("www.","")) + "</a>"
    ).join("");
    toast("Busca ok: " + (d.count ?? 0) + " vagas");
    await loadPipeline();
    location.hash = "#vagas";
  } catch (e) { toast(e.message, true); }
};

document.getElementById("btnRefreshJobs").onclick = () => loadPipeline().catch((e) => toast(e.message, true));
document.getElementById("btnRefreshApps").onclick = () => loadPipeline().catch((e) => toast(e.message, true));

document.getElementById("appFilters").onclick = (ev) => {
  const btn = ev.target.closest("[data-track]");
  if (!btn) return;
  state.appTrack = btn.getAttribute("data-track") || "";
  document.querySelectorAll("#appFilters .chip").forEach((c) => c.classList.toggle("on", c === btn));
  renderApps();
};

async function runAutoApply(id, skipOptimize) {
  let m = state.matches[id];
  if (!skipOptimize || !m?.path) {
    toast("Otimizando currículo ATS…");
    const opt = await api("optimize", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: id }),
    });
    m = opt.result || opt;
    state.matches[id] = m;
  }
  toast("Auto-aplicando (apply_to_job)…");
  const d = await api("apply", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jobId: id,
      optimizedResumePath: m?.path,
      notes: m ? ("ATS match " + m.matchAfter + "%; autoAttempted") : "autoAttempted",
    }),
  });
  if (d.applyUrl) {
    try { window.open(d.applyUrl, "_blank", "noopener"); } catch (_) {}
  }
  const st = d.application?.status || "applying";
  toast(
    d.autoAttempted !== false
      ? ("Auto-apply " + st + (d.probeOk ? " · URL ok" : " · board pode pedir login"))
      : ("Aplicação " + st),
  );
  await loadPipeline();
  location.hash = "#painel";
}

document.body.addEventListener("click", async (ev) => {
  const btn = ev.target.closest("[data-act]");
  if (!btn) return;
  const act = btn.getAttribute("data-act");
  const id = btn.getAttribute("data-id");
  btn.disabled = true;
  try {
    if (act === "approve" || act === "reject") {
      await api("decide", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: id, decision: act === "approve" ? "approved" : "rejected" }),
      });
      if (act === "reject") {
        toast("Vaga recusada");
        await loadPipeline();
      } else {
        toast("Aprovada — Match ATS + auto-apply…");
        await runAutoApply(id);
      }
    } else if (act === "optimize") {
      toast("Otimizando ATS…");
      const d = await api("optimize", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: id }),
      });
      if (d.result) state.matches[id] = d.result;
      else state.matches[id] = d;
      toast("Match " + (state.matches[id].matchAfter ?? "?") + "% — iniciando auto-apply…");
      await runAutoApply(id, true);
    } else if (act === "apply") {
      await runAutoApply(id);
    }
  } catch (e) {
    toast(e.message, true);
  } finally {
    btn.disabled = false;
  }
});

const links = [...document.querySelectorAll(".stage-link")];
const stages = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
function syncNav() {
  let current = stages[0];
  for (const s of stages) {
    if (s.getBoundingClientRect().top <= 96) current = s;
  }
  links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + current.id));
}
window.addEventListener("scroll", syncNav, { passive: true });
syncNav();

loadPipeline().catch((e) => toast(e.message, true));
</script>
</body>
</html>`;
}
