import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import type { ApplicationRecord } from "../lib/defaults.js";
import {
  getApplication,
  getJob,
  isApproved,
  putApplication,
} from "../lib/store.js";

export default defineTool({
  description: prompt`
    Inicia candidatura assistida a uma vaga. RECUSA a menos que a vaga esteja
    approved em host.kv. Em v1 registra a aplicação como queued/applying para
    fluxo assistido (browser automation completo fora do escopo).
  `,
  effect: "write",
  inputSchema: z.object({
    jobId: z.string().min(1),
    optimizedResumePath: z.string().optional(),
    notes: z.string().optional(),
  }),
  async execute({ jobId, optimizedResumePath, notes }, ctx) {
    if (ctx.session.purpose === "eval") {
      return {
        ok: false,
        refused: true,
        error: "apply_to_job is stubbed in eval sessions.",
      };
    }

    const job = await getJob(ctx.host.kv, jobId);
    if (!isApproved(job)) {
      return {
        ok: false,
        refused: true,
        error:
          "Candidatura recusada: a vaga não está approved em host.kv. Peça aprovação explícita (Telegram ou decide_job).",
      };
    }

    const appId = `app-${jobId}`;
    const existing = await getApplication(ctx.host.kv, appId);
    const now = new Date().toISOString();
    const app: ApplicationRecord = {
      id: appId,
      jobId,
      track: job!.track,
      company: job!.company,
      title: job!.title,
      status: "queued",
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      nextSteps:
        "Abrir URL da vaga e concluir candidatura assistida com o currículo otimizado.",
      notes: notes ?? existing?.notes,
      optimizedResumePath:
        optimizedResumePath ?? existing?.optimizedResumePath,
    };
    await putApplication(ctx.host.kv, app);

    return {
      ok: true,
      refused: false,
      application: app,
      applyUrl: job!.url,
      guidance:
        "v1: aplicação enfileirada. Use computer control / fluxo assistido na URL; atualize status com tracking depois.",
    };
  },
});
