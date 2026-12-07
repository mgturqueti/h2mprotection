import {
  defineChannel,
  GET,
  POST,
  localDev,
} from "@grok/agent-sdk/channels";
import * as z from "zod/v4";
import {
  telegramEnvStatus,
  writeTelegramEnv,
} from "../lib/local-env.js";
import {
  ensureDefaults,
  getResume,
  listApplications,
  listApprovedJobs,
  listPendingJobs,
  saveProfile,
} from "../lib/store.js";
import { telegramConfigured } from "../lib/telegram.js";
import { portalHtml } from "../lib/portal-page.js";

function toolError(result: { isError: boolean; result: unknown }, name: string) {
  if (!result.isError) return null;
  return Response.json(
    { ok: false, error: `${name} falhou`, detail: result.result },
    { status: 500 },
  );
}

export default defineChannel({
  auth: [localDev()],
  routes: [
    GET("/", {
      description: "Portal local HTML — etapas Vagas → Match → Aplicação → Painel",
      querySchema: z.object({}),
      handler: async () =>
        new Response(portalHtml(), {
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
    }),

    GET("/status", {
      description: "Status mascarado do Telegram + contagens",
      querySchema: z.object({}),
      handler: async (_req, { host }) => {
        const profile = await ensureDefaults(host.kv);
        const pending = await listPendingJobs(host.kv);
        const approved = await listApprovedJobs(host.kv);
        const apps = await listApplications(host.kv);
        const telegram = await telegramEnvStatus();
        return Response.json({
          telegram,
          runtimeTokenConfigured: telegramConfigured(),
          chatId: profile.telegramChatId ?? null,
          pendingCount: pending.length,
          approvedCount: approved.length,
          applicationsCount: apps.length,
          envPath: telegram.envPath,
          candidate: profile.candidate.name,
        });
      },
    }),

    GET("/pipeline", {
      description:
        "Snapshot do funil: perfil, pendentes, aprovadas, candidaturas",
      querySchema: z.object({}),
      handler: async (_req, { host }) => {
        const profile = await ensureDefaults(host.kv);
        const [pending, approved, applications, resumeSales, resumeIt, telegram] =
          await Promise.all([
            listPendingJobs(host.kv),
            listApprovedJobs(host.kv),
            listApplications(host.kv),
            getResume(host.kv, "sales"),
            getResume(host.kv, "it"),
            telegramEnvStatus(),
          ]);
        const mapJob = (j: (typeof pending)[number]) => ({
          id: j.id,
          track: j.track,
          title: j.title,
          company: j.company,
          location: j.location,
          remote: j.remote,
          baseSalaryUsd: j.baseSalaryUsd,
          url: j.url,
          source: j.source,
          decision: j.decision,
          foundAt: j.foundAt,
          decidedAt: j.decidedAt,
        });
        return Response.json({
          ok: true,
          profile: {
            candidate: profile.candidate,
            filters: profile.filters,
            telegramChatId: profile.telegramChatId ?? null,
            updatedAt: profile.updatedAt,
            resumeSales,
            resumeIt,
          },
          pending: pending.map(mapJob),
          approved: approved.map(mapJob),
          applications,
          telegram,
          envPath: telegram.envPath,
        });
      },
    }),

    GET("/jobs", {
      description: "Lista vagas pendentes (list_pending_jobs)",
      querySchema: z.object({}),
      handler: async (_req, { callTool }) => {
        const result = await callTool("list_pending_jobs", {});
        const err = toolError(result, "list_pending_jobs");
        if (err) return err;
        return Response.json({ ok: true, ...(result.result as object) });
      },
    }),

    GET("/applications", {
      description: "Lista candidaturas (list_applications)",
      querySchema: z.object({
        track: z.enum(["sales", "it"]).optional(),
      }),
      handler: async (_req, { query, callTool }) => {
        const result = await callTool(
          "list_applications",
          query.track ? { track: query.track } : {},
        );
        const err = toolError(result, "list_applications");
        if (err) return err;
        return Response.json({ ok: true, ...(result.result as object) });
      },
    }),

    POST("/search", {
      description: "Dispara search_jobs e devolve resumo + boardLinks",
      bodySchema: z.object({
        track: z.enum(["sales", "it"]).optional(),
        query: z.string().optional(),
      }),
      handler: async (_req, { body, callTool }) => {
        const result = await callTool("search_jobs", body ?? {});
        const err = toolError(result, "search_jobs");
        if (err) return err;
        const payload = result.result as {
          count?: number;
          liveCount?: number;
          demo?: boolean;
          source?: string;
          note?: string | null;
          boardLinks?: string[];
          jobs?: unknown[];
        };
        return Response.json({
          ok: true,
          count: payload?.count ?? 0,
          liveCount: payload?.liveCount ?? 0,
          demo: payload?.demo ?? false,
          source: payload?.source,
          note: payload?.note ?? null,
          boardLinks: payload?.boardLinks ?? [],
          jobs: payload?.jobs ?? [],
        });
      },
    }),

    POST("/decide", {
      description: "Aprovar/recusar vaga (decide_job)",
      bodySchema: z.object({
        jobId: z.string().min(1),
        decision: z.enum(["approved", "rejected"]),
      }),
      handler: async (_req, { body, callTool }) => {
        const result = await callTool("decide_job", body);
        const err = toolError(result, "decide_job");
        if (err) return err;
        const payload = result.result as { ok?: boolean; error?: string };
        if (payload && payload.ok === false) {
          return Response.json(
            { ok: false, error: payload.error ?? "decide_job recusou" },
            { status: 400 },
          );
        }
        return Response.json({ ok: true, ...(payload as object) });
      },
    }),

    POST("/optimize", {
      description: "Otimiza currículo ATS / match % (optimize_resume)",
      bodySchema: z.object({
        jobId: z.string().min(1),
      }),
      handler: async (_req, { body, callTool }) => {
        const result = await callTool("optimize_resume", body);
        const err = toolError(result, "optimize_resume");
        if (err) return err;
        const payload = result.result as { ok?: boolean; error?: string };
        if (payload && payload.ok === false) {
          return Response.json(
            { ok: false, error: payload.error ?? "optimize_resume recusou" },
            { status: 400 },
          );
        }
        return Response.json({ ok: true, result: payload, ...payload });
      },
    }),

    POST("/apply", {
      description: "Enfileira aplicação automática (apply_to_job)",
      bodySchema: z.object({
        jobId: z.string().min(1),
        optimizedResumePath: z.string().optional(),
        notes: z.string().optional(),
      }),
      handler: async (_req, { body, callTool }) => {
        const result = await callTool("apply_to_job", body);
        const err = toolError(result, "apply_to_job");
        if (err) return err;
        const payload = result.result as {
          ok?: boolean;
          refused?: boolean;
          error?: string;
          application?: unknown;
          applyUrl?: string;
          guidance?: string;
        };
        if (payload && (payload.ok === false || payload.refused)) {
          return Response.json(
            {
              ok: false,
              refused: !!payload.refused,
              error: payload.error ?? "apply_to_job recusou",
            },
            { status: 400 },
          );
        }
        return Response.json({
          ok: true,
          application: payload.application,
          applyUrl: payload.applyUrl,
          guidance: payload.guidance,
          autoAttempted: (payload as { autoAttempted?: boolean }).autoAttempted ?? true,
          probeOk: (payload as { probeOk?: boolean }).probeOk ?? false,
          optimizedResumePath: (payload as { optimizedResumePath?: string })
            .optimizedResumePath,
        });
      },
    }),

    POST("/profile", {
      description: "Salva perfil/currículos (save_profile)",
      bodySchema: z.object({
        telegramChatId: z.string().optional(),
        minBaseSalaryUsd: z.number().int().positive().optional(),
        includeRemote: z.boolean().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        radiusMiles: z.number().int().positive().optional(),
        resumeSales: z.string().optional(),
        resumeIt: z.string().optional(),
      }),
      handler: async (_req, { body, callTool }) => {
        const result = await callTool("save_profile", body ?? {});
        const err = toolError(result, "save_profile");
        if (err) return err;
        return Response.json({ ok: true, ...(result.result as object) });
      },
    }),

    POST("/telegram-config", {
      description: "Grava token/secret em .env local e opcionalmente chatId",
      bodySchema: z.object({
        botToken: z.string().optional(),
        webhookSecret: z.string().optional(),
        chatId: z.string().optional(),
      }),
      handler: async (_req, { body, host }) => {
        const written = await writeTelegramEnv({
          botToken: body.botToken,
          webhookSecret: body.webhookSecret,
        });
        if (!written.ok) {
          return Response.json(
            { ok: false, error: written.error },
            { status: 400 },
          );
        }
        let chatId: string | undefined;
        const rawChat = body.chatId?.trim();
        if (rawChat) {
          const profile = await saveProfile(host.kv, {
            telegramChatId: rawChat,
          });
          chatId = profile.telegramChatId;
        }
        return Response.json({
          ok: true,
          path: written.path,
          chatId: chatId ?? null,
          status: await telegramEnvStatus(),
        });
      },
    }),
  ],
});
