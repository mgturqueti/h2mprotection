import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  formatJobCard,
  jobCardMarkup,
  sendTelegramMessage,
  telegramConfigured,
} from "../lib/telegram.js";
import { getJob, getProfile } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Envia mensagem ao Telegram do candidato. Use para cartões de vaga com
    botões Aprovar/Recusar ou atualizações de status. Requer TELEGRAM_BOT_TOKEN
    e chat id (salvo no perfil ou passado explicitamente).
  `,
  effect: "write",
  inputSchema: z.object({
    chatId: z.string().optional(),
    text: z.string().optional(),
    jobId: z.string().optional(),
  }),
  async execute({ chatId, text, jobId }, ctx) {
    if (ctx.session.purpose === "eval") {
      return {
        ok: true,
        stubbed: true,
        delivered: false,
        note: "Telegram send skipped in eval session.",
      };
    }

    if (!telegramConfigured()) {
      return {
        ok: false,
        error:
          "TELEGRAM_BOT_TOKEN ausente. Configure o secret e tente novamente.",
      };
    }

    const profile = await getProfile(ctx.host.kv);
    const targetChat = chatId ?? profile.telegramChatId;
    if (!targetChat) {
      return {
        ok: false,
        error:
          "chatId do Telegram desconhecido. Peça ao usuário para enviar /start ao bot ou passe chatId.",
      };
    }

    let message = text?.trim() ?? "";
    let replyMarkup: unknown;
    if (jobId) {
      const job = await getJob(ctx.host.kv, jobId);
      if (!job) {
        return { ok: false, error: `Job ${jobId} not found` };
      }
      message = formatJobCard(job);
      replyMarkup = jobCardMarkup(job.id);
    }
    if (!message) {
      return { ok: false, error: "Informe text ou jobId." };
    }

    const result = await sendTelegramMessage({
      chatId: targetChat,
      text: message,
      replyMarkup,
    });
    return {
      ok: result.ok,
      delivered: result.ok,
      status: result.status,
      error: result.error ?? null,
    };
  },
});
