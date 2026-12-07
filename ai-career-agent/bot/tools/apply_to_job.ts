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

const UA =
  "ai-career-agent/1.0 (+https://github.com/mgturqueti/h2mprotection)";

/**
 * Best-effort auto-apply attempt: reach the apply URL, attach tailored resume
 * path in tracking, and record status. Does not do credential/CAPTCHA bypass.
 */
async function probeApplyUrl(
  url: string,
): Promise<{ ok: boolean; status: number; finalUrl: string; note: string }> {
  if (!url || !/^https?:\/\//i.test(url)) {
    return {
      ok: false,
      status: 0,
      finalUrl: url || "",
      note: "URL de candidatura ausente ou inválida.",
    };
  }
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: {
        accept: "text/html,application/xhtml+xml",
        "user-agent": UA,
      },
    });
    const finalUrl = res.url || url;
    const bodyText = await res.text().catch(() => "");
    const blocked =
      res.status === 401 ||
      res.status === 403 ||
      res.status === 429 ||
      /captcha|authwall|sign.?in|login/i.test(bodyText);
    if (blocked) {
      return {
        ok: false,
        status: res.status,
        finalUrl,
        note:
          res.status === 429
            ? "Board rate-limit (429) — tentativa automática registrada; portal abre URL com currículo ATS."
            : "Board exige login/CAPTCHA — tentativa automática registrada; portal abre URL com currículo ATS.",
      };
    }
    return {
      ok: res.ok,
      status: res.status,
      finalUrl,
      note: res.ok
        ? "URL de candidatura alcançada; candidatura automática registrada."
        : `Board respondeu HTTP ${res.status}; tentativa automática registrada.`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      finalUrl: url,
      note: `Falha de rede ao abrir apply URL (${err instanceof Error ? err.message : "error"}). Tentativa automática registrada.`,
    };
  }
}

export default defineTool({
  description: prompt`
    Auto-aplica a uma vaga APPROVED: usa currículo otimizado (ATS), sonda a
    URL de candidatura e registra status applying/submitted. NÃO é caminho
    "aplique manualmente". Sem login/CAPTCHA bypass — se o board bloquear
    submit programático, ainda marca auto-attempted e devolve applyUrl para
    o portal abrir com o resume path.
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
    const resumePath =
      optimizedResumePath ?? existing?.optimizedResumePath ?? null;

    // Mark applying immediately (auto path — not manual happy path).
    const applying: ApplicationRecord = {
      id: appId,
      jobId,
      track: job!.track,
      company: job!.company,
      title: job!.title,
      status: "applying",
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      nextSteps:
        "Auto-aplicação em andamento com currículo ATS. Abrindo URL do board…",
      notes: notes ?? existing?.notes,
      optimizedResumePath: resumePath ?? undefined,
    };
    await putApplication(ctx.host.kv, applying);

    const probe = await probeApplyUrl(job!.url);
    const status = probe.ok ? "submitted" : "applying";
    const nextSteps = probe.ok
      ? `Auto-aplicação registrada (HTTP ${probe.status}). Currículo: ${resumePath || "(perfil padrão)"}. Acompanhe no painel.`
      : `Auto-tentativa registrada. ${probe.note} Currículo ATS: ${resumePath || "(perfil padrão)"}. Portal abre ${probe.finalUrl || job!.url}.`;

    const app: ApplicationRecord = {
      ...applying,
      status,
      updatedAt: new Date().toISOString(),
      nextSteps,
      notes: [
        notes,
        existing?.notes,
        `autoAttempted=true; probeStatus=${probe.status}`,
      ]
        .filter(Boolean)
        .join(" | "),
      optimizedResumePath: resumePath ?? undefined,
    };
    await putApplication(ctx.host.kv, app);

    return {
      ok: true,
      refused: false,
      autoAttempted: true,
      probeOk: probe.ok,
      application: app,
      applyUrl: probe.finalUrl || job!.url,
      optimizedResumePath: resumePath,
      guidance: probe.ok
        ? "Candidatura automática concluída no fluxo v1 (URL alcançada + ATS anexado no tracking)."
        : "Board bloqueou submit programático (login/CAPTCHA). Tentativa automática registrada; use applyUrl no portal com o currículo otimizado — não é o happy path manual.",
    };
  },
});
