import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listApplications, putApplication, getApplication } from "../lib/store.js";
import type { ApplicationStatus } from "../lib/defaults.js";

export default defineTool({
  description: prompt`
    Lista candidaturas rastreadas (por track Sales/IT) ou atualiza status/next
    steps de uma aplicação existente.
  `,
  effect: "idempotent",
  inputSchema: z.object({
    track: z.enum(["sales", "it"]).optional(),
    update: z
      .object({
        applicationId: z.string().min(1),
        status: z
          .enum([
            "queued",
            "optimizing",
            "applying",
            "submitted",
            "interview",
            "rejected",
            "offer",
            "withdrawn",
          ])
          .optional(),
        nextSteps: z.string().optional(),
        notes: z.string().optional(),
      })
      .optional(),
  }),
  async execute({ track, update }, ctx) {
    if (update) {
      const existing = await getApplication(ctx.host.kv, update.applicationId);
      if (!existing) {
        return { ok: false, error: `Application ${update.applicationId} not found` };
      }
      const next = {
        ...existing,
        status: (update.status ?? existing.status) as ApplicationStatus,
        nextSteps: update.nextSteps ?? existing.nextSteps,
        notes: update.notes ?? existing.notes,
        updatedAt: new Date().toISOString(),
      };
      await putApplication(ctx.host.kv, next);
      return { ok: true, updated: next };
    }

    const apps = await listApplications(ctx.host.kv, track);
    const byWeek = new Map<string, number>();
    for (const app of apps) {
      const d = new Date(app.createdAt);
      const week = `${d.getUTCFullYear()}-W${String(Math.ceil(d.getUTCDate() / 7)).padStart(2, "0")}`;
      byWeek.set(week, (byWeek.get(week) ?? 0) + 1);
    }
    return {
      ok: true,
      count: apps.length,
      byTrack: {
        sales: apps.filter((a) => a.track === "sales").length,
        it: apps.filter((a) => a.track === "it").length,
      },
      byWeek: Object.fromEntries(byWeek),
      applications: apps,
    };
  },
});
