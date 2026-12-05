import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { searchJobs } from "../lib/job-search.js";
import { getJob, getProfile, putJob } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Busca vagas full-time com salário base >= filtro (padrão US$ 50k) em
    Davenport/FL–Orlando (~30 mi) + remoto, nos tracks Sales e/ou IT.
    Persiste candidatas pendentes em host.kv para aprovação.
    Funciona no playground sem Telegram; se a API live falhar, devolve
    catálogo fallback + note. Depois chame list_pending_jobs.
  `,
  effect: "idempotent",
  inputSchema: z.object({
    track: z.enum(["sales", "it"]).optional(),
    query: z.string().optional(),
  }),
  async execute({ track, query }, ctx) {
    const profile = await getProfile(ctx.host.kv);
    const { jobs, source, note } = await searchJobs({ profile, track, query });
    const saved = [];
    for (const job of jobs) {
      const existing = await getJob(ctx.host.kv, job.id);
      if (existing) {
        saved.push({
          id: existing.id,
          decision: existing.decision,
          title: existing.title,
          company: existing.company,
          reused: true,
        });
        continue;
      }
      await putJob(ctx.host.kv, job);
      saved.push({
        id: job.id,
        decision: job.decision,
        title: job.title,
        company: job.company,
        track: job.track,
        location: job.location,
        remote: job.remote,
        baseSalaryUsd: job.baseSalaryUsd,
        url: job.url,
        reused: false,
      });
    }
    return {
      count: saved.length,
      source,
      note: note ?? null,
      jobs: saved,
    };
  },
});
