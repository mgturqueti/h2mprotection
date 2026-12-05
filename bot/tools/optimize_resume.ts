import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { getJob, getResume, isApproved } from "../lib/store.js";

function extractKeywords(description: string): string[] {
  const stop = new Set([
    "with",
    "that",
    "this",
    "from",
    "your",
    "have",
    "will",
    "and",
    "the",
    "for",
    "are",
    "our",
    "you",
  ]);
  const words = description
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s/-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stop.has(w));
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([w]) => w);
}

function scoreOverlap(resume: string, keywords: string[]): number {
  const hay = resume.toLowerCase();
  if (keywords.length === 0) return 0;
  const hits = keywords.filter((k) => hay.includes(k)).length;
  return Math.round((hits / keywords.length) * 100);
}

export default defineTool({
  description: prompt`
    Otimiza o currículo (Sales ou IT conforme a vaga) para ATS, mirando alto
    match com a descrição. Só funciona se a vaga estiver approved em host.kv.
    Grava um markdown otimizado no workspace da sessão.
  `,
  effect: "write",
  inputSchema: z.object({
    jobId: z.string().min(1),
  }),
  async execute({ jobId }, ctx) {
    const job = await getJob(ctx.host.kv, jobId);
    if (!isApproved(job)) {
      return {
        ok: false,
        error:
          "Vaga não aprovada. Chame decide_job com decision=approved antes de otimizar.",
      };
    }
    const resume = await getResume(ctx.host.kv, job!.track);
    const keywords = extractKeywords(`${job!.title} ${job!.description}`);
    const before = scoreOverlap(resume, keywords);
    const missing = keywords.filter((k) => !resume.toLowerCase().includes(k));
    const keywordBlock =
      missing.length > 0
        ? `\n\n## ATS TARGET KEYWORDS (role-aligned)\n- ${missing.slice(0, 16).join(" | ")}\n`
        : "\n";
    const optimized = `${resume.trim()}\n${keywordBlock}\n---\nTailored for: ${job!.title} @ ${job!.company} (${jobId})\n`;
    const after = scoreOverlap(optimized, keywords);
    const outDir = join(ctx.workspaceDir, "optimized-resumes");
    await mkdir(outDir, { recursive: true });
    const relativePath = `optimized-resumes/${jobId}-${job!.track}.md`;
    await writeFile(join(ctx.workspaceDir, relativePath), optimized, "utf8");
    return {
      ok: true,
      jobId,
      track: job!.track,
      matchBefore: before,
      matchAfter: after,
      target: 95,
      keywordsUsed: keywords.slice(0, 16),
      path: relativePath,
      note:
        after >= 95
          ? "Match estimado >= 95%."
          : "Match estimado abaixo de 95%; revise palavras-chave antes de aplicar.",
    };
  },
});
