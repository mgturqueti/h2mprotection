type TelegramSendResult = {
  ok: boolean;
  status: number;
  body: unknown;
  error?: string;
};

function botToken(): string | undefined {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  return token || undefined;
}

export function telegramConfigured(): boolean {
  return Boolean(botToken());
}

async function telegramApi(
  method: string,
  payload: Record<string, unknown>,
): Promise<TelegramSendResult> {
  const token = botToken();
  if (!token) {
    return {
      ok: false,
      status: 0,
      body: null,
      error:
        "TELEGRAM_BOT_TOKEN is not set. Bind the secret before sending messages.",
    };
  }

  const response = await fetch(
    `https://api.telegram.org/bot${token}/${method}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  const body = (await response.json().catch(() => null)) as unknown;
  const ok =
    response.ok &&
    typeof body === "object" &&
    body !== null &&
    "ok" in body &&
    (body as { ok: unknown }).ok === true;
  return {
    ok,
    status: response.status,
    body,
    error: ok
      ? undefined
      : `Telegram API ${method} failed (HTTP ${response.status})`,
  };
}

export async function sendTelegramMessage(args: {
  chatId: string;
  text: string;
  replyMarkup?: unknown;
}): Promise<TelegramSendResult> {
  return telegramApi("sendMessage", {
    chat_id: args.chatId,
    text: args.text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: args.replyMarkup,
  });
}

export async function answerCallbackQuery(args: {
  callbackQueryId: string;
  text?: string;
}): Promise<TelegramSendResult> {
  return telegramApi("answerCallbackQuery", {
    callback_query_id: args.callbackQueryId,
    text: args.text,
  });
}

export function jobCardMarkup(jobId: string) {
  return {
    inline_keyboard: [
      [
        { text: "✅ Aprovar", callback_data: `approve:${jobId}` },
        { text: "❌ Recusar", callback_data: `reject:${jobId}` },
      ],
    ],
  };
}

export function formatJobCard(job: {
  id: string;
  track: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  baseSalaryUsd: number | null;
  url: string;
}): string {
  const salary =
    job.baseSalaryUsd != null
      ? `US$ ${job.baseSalaryUsd.toLocaleString("en-US")}/ano`
      : "salário base não informado";
  const remote = job.remote ? "Remoto" : "Presencial/Híbrido";
  return [
    `<b>Nova vaga (${job.track.toUpperCase()})</b>`,
    `<b>${escapeHtml(job.title)}</b> — ${escapeHtml(job.company)}`,
    `${escapeHtml(job.location)} · ${remote}`,
    salary,
    `ID: <code>${escapeHtml(job.id)}</code>`,
    job.url ? `<a href="${escapeHtml(job.url)}">Abrir vaga</a>` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
