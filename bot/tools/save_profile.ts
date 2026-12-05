import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { saveProfile } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Salva ou atualiza o perfil do candidato, filtros de busca e/ou textos dos
    currículos (Sales / IT). Use quando o usuário mudar localização, salário
    mínimo, tracks ou enviar um currículo novo.
  `,
  effect: "write",
  inputSchema: z.object({
    telegramChatId: z.string().optional(),
    minBaseSalaryUsd: z.number().int().positive().optional(),
    includeRemote: z.boolean().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    radiusMiles: z.number().int().positive().optional(),
    resumeSales: z.string().optional(),
    resumeIt: z.string().optional(),
  }),
  async execute(input, ctx) {
    const profile = await saveProfile(ctx.host.kv, input);
    return {
      saved: true,
      profile: {
        candidate: profile.candidate,
        telegramChatId: profile.telegramChatId ?? null,
        filters: profile.filters,
        updatedAt: profile.updatedAt,
      },
    };
  },
});
