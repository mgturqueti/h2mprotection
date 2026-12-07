import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { searchJobs } from "../lib/job-search.js";
import { getJob, getProfile, putJob } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Busca vagas reais: LinkedIn guest, Indeed RSS/HTML (quando não bloqueado),
    Remotive, RemoteOK, Arbeitnow. Filtros full-time, salário base, min US$50k,
    Davenport/FL–Orlando ~30mi OU remoto; tracks Sales/IT. Persiste pendentes.
    Sem login/CAPTCHA bypass. Se Indeed/LinkedIn bloquear, note + boardLinks.
    Depois: list_pending_jobs no portal/chat.
  `,
  effect: "idempotent",
  inputSchema: z.object({
    track: z.enum(["sales", "it"]).optional(),
    query: z.string().optional(),
  }),
  async execute({ track, query }, ctx) {
    const profile = await getProfile(ctx.host.kv);
    const { jobs, source, note, boardLinks, liveCount, demo } = await searchJobs({
      profile,
      track,
      query,
    });
    const saved = [];
    for (const job of jobs) {
      const existing = await getJob(ctx.host.kv, job.id);
      if (existing) {
        saved.push({
          id: existing.id,
          decision: existing.decision,
          title: existing.title,
          company: existing.company,
          track: existing.track,
          url: existing.url,
          source: existing.source,
          baseSalaryUsd: existing.baseSalaryUsd,
          demo: existing.source === "demo",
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
        source: job.source,
        demo: job.source === "demo",
        reused: false,
      });
    }
    return {
      count: saved.length,
      liveCount,
      demo,
      source,
      note: note ?? null,
      boardLinks: boardLinks ?? [],
      jobs: saved,
    };
  },
});
