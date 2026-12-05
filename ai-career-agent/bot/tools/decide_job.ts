import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { decideJob } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Gate de aprovação: marca uma vaga como approved ou rejected em host.kv.
    Só vagas approved podem seguir para optimize_resume / apply_to_job.
  `,
  effect: "write",
  inputSchema: z.object({
    jobId: z.string().min(1),
    decision: z.enum(["approved", "rejected"]),
  }),
  async execute({ jobId, decision }, ctx) {
    const result = await decideJob(ctx.host.kv, jobId, decision);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    return {
      ok: true,
      job: {
        id: result.job.id,
        decision: result.job.decision,
        decidedAt: result.job.decidedAt,
        title: result.job.title,
        company: result.job.company,
        track: result.job.track,
      },
    };
  },
});
