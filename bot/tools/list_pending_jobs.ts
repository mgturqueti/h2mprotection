import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listPendingJobs } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Lista vagas ainda pendentes de aprovação/recusa pelo usuário.
  `,
  effect: "read",
  inputSchema: z.object({}),
  async execute(_input, ctx) {
    const jobs = await listPendingJobs(ctx.host.kv);
    return {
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
        foundAt: j.foundAt,
      })),
    };
  },
});
