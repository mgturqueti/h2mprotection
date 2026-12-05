import {
  defineChannel,
  POST,
  sharedSecretAuth,
} from "@grok/agent-sdk/channels";
import * as z from "zod/v4";
import {
  answerCallbackQuery,
  sendTelegramMessage,
} from "../lib/telegram.js";

type TelegramState = {
  chatId: string;
};

const telegramUpdate = z.object({
  update_id: z.number().optional(),
  message: z
    .object({
      message_id: z.number().optional(),
      text: z.string().optional(),
      chat: z.object({ id: z.union([z.number(), z.string()]) }),
      from: z
        .object({
          id: z.union([z.number(), z.string()]).optional(),
          username: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
  callback_query: z
    .object({
      id: z.string(),
      data: z.string().optional(),
      from: z
        .object({
          id: z.union([z.number(), z.string()]).optional(),
          username: z.string().optional(),
        })
        .optional(),
      message: z
        .object({
          chat: z.object({ id: z.union([z.number(), z.string()]) }),
        })
        .optional(),
    })
    .optional(),
});

/**
 * Hosted route (after deploy):
 *   POST https://<alias-host>/ai-career-agent/v1/channels/telegram/webhook
 * Auth: Telegram setWebhook secret_token must equal deployment secret
 * TELEGRAM_WEBHOOK_SECRET (compared on header X-Telegram-Bot-Api-Secret-Token).
 */
export default defineChannel<TelegramState>({
  state: { chatId: "" },
  auth: [
    sharedSecretAuth({
      header: "X-Telegram-Bot-Api-Secret-Token",
      secret: "TELEGRAM_WEBHOOK_SECRET",
    }),
  ],
  routes: [
    POST("/webhook", {
      description:
        "Telegram Bot API webhook (messages + approve/reject callbacks)",
      bodySchema: telegramUpdate,
      handler: async (_request, { body, send, waitUntil, callTool }) => {
        const callback = body.callback_query;
        if (callback?.data && callback.message?.chat.id != null) {
          const chatId = String(callback.message.chat.id);
          const [action, jobId] = callback.data.split(":");
          if (
            (action === "approve" || action === "reject") &&
            typeof jobId === "string" &&
            jobId.length > 0
          ) {
            const decision = action === "approve" ? "approved" : "rejected";
            const decided = await callTool("decide_job", {
              jobId,
              decision,
            });
            await answerCallbackQuery({
              callbackQueryId: callback.id,
              text:
                decision === "approved" ? "Vaga aprovada" : "Vaga recusada",
            });
            const statusText =
              !decided.isError &&
              decided.result &&
              typeof decided.result === "object" &&
              "ok" in decided.result &&
              (decided.result as { ok: unknown }).ok === true
                ? decision === "approved"
                  ? `✅ Vaga <code>${jobId}</code> aprovada. Posso otimizar o currículo e preparar a candidatura.`
                  : `❌ Vaga <code>${jobId}</code> recusada.`
                : `Não consegui registrar a decisão da vaga <code>${jobId}</code>.`;
            await sendTelegramMessage({ chatId, text: statusText });

            if (decision === "approved") {
              waitUntil(
                send(
                  `O usuário aprovou a vaga ${jobId} no Telegram. Otimize o currículo com optimize_resume e explique os próximos passos em português. Não aplique sem confirmar.`,
                  {
                    continuationToken: `telegram:${chatId}`,
                    state: { chatId },
                    title: `Telegram ${chatId}`,
                  },
                ),
              );
            }
            return new Response(null, { status: 202 });
          }
        }

        const message = body.message;
        if (message?.chat.id != null) {
          const chatId = String(message.chat.id);
          const text = message.text?.trim() || "";

          await callTool("save_profile", { telegramChatId: chatId });

          if (text === "/start" || text.toLowerCase() === "start") {
            await sendTelegramMessage({
              chatId,
              text: [
                "<b>AI Career Agent</b> conectado.",
                "Eu busco vagas Sales/IT (Davenport–Orlando + remoto, full-time, base ≥ US$ 50k), mando cartões aqui para você aprovar/recusar, e só depois otimizo o currículo / candidatura.",
                "Comandos úteis: <code>buscar</code>, <code>pendentes</code>, <code>candidaturas</code>.",
              ].join("\n"),
            });
            return new Response(null, { status: 202 });
          }

          const promptMessage =
            text.length > 0
              ? `Mensagem do Telegram (chat ${chatId}): ${text}\nResponda em português. Use as tools quando fizer sentido (buscar vagas, listar pendentes/candidaturas, enviar cartões).`
              : `Atualização do Telegram no chat ${chatId} sem texto. Confirme o vínculo e aguarde.`;

          waitUntil(
            send(promptMessage, {
              continuationToken: `telegram:${chatId}`,
              state: { chatId },
              title: `Telegram ${chatId}`,
            }),
          );
        }

        return new Response(null, { status: 202 });
      },
    }),
  ],
  events: {
    async "message.completed"(event, channel) {
      if (event.data.finishReason === "tool_call" || event.data.text === "") {
        return;
      }
      const chatId = channel.state.chatId;
      if (!chatId) return;
      await sendTelegramMessage({
        chatId,
        text: event.data.text.slice(0, 3500),
      });
    },
  },
});
