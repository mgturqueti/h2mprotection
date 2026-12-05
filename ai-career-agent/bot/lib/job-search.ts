import { createHash } from "node:crypto";
import {
  DEFAULT_FILTERS,
  type JobRecord,
  type Profile,
  type Track,
} from "./defaults.js";

function slugId(parts: string[]): string {
  const raw = parts.join("|").toLowerCase();
  return createHash("sha256").update(raw).digest("hex").slice(0, 12);
}

const UA =
  "ai-career-agent/1.0 (+https://github.com/mgturqueti/h2mprotection)";

function matchesGeo(location: string, remote: boolean, profile: Profile): boolean {
  if (remote && profile.filters.geo.includeRemote) return true;
  const hay = location.toLowerCase();
  const needles = [
    profile.filters.geo.city,
    profile.filters.geo.state,
    "orlando",
    "florida",
    "usa",
    "united states",
    "americas",
    ...profile.filters.geo.nearby,
  ].map((s) => s.toLowerCase());
  return needles.some((n) => hay.includes(n));
}

/** Parse base annual USD from free-text salary fields. */
export function parseSalary(text: string): number | null {
  const t = text.replace(/,/g, "").replace(/\u2013|\u2014/g, "-");
  const monthly = t.match(/\$\s?(\d+(?:\.\d+)?)\s?k?\s*(?:-|to)?\s*(?:\$\s?)?(\d+(?:\.\d+)?)?\s?k?\s*\/\s*month/i);
  if (monthly) {
    let n = Number(monthly[1]);
    if (/k/i.test(monthly[0]) && n < 1000) n *= 1000;
    if (Number.isFinite(n)) return Math.round(n * 12);
  }
  const hourly = t.match(/\$\s?(\d+(?:\.\d+)?)\s*(?:-|to)?\s*(?:\$\s?)?(\d+(?:\.\d+)?)?\s*\/\s*hour/i);
  if (hourly) {
    const n = Number(hourly[1]);
    if (Number.isFinite(n)) return Math.round(n * 2080);
  }
  const yearly = t.match(
    /\$\s?(\d{2,3})(\d{3})\b/,
  );
  if (yearly) {
    const low = Number(`${yearly[1]}${yearly[2]}`);
    if (Number.isFinite(low) && low >= 20000) return low;
  }
  const k = t.match(/\$\s?(\d{2,3})\s?k\b/i);
  if (k) {
    const n = Number(k[1]) * 1000;
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function classifyTrack(title: string, description = ""): Track | null {
  // Prefer title; use a short description prefix only as tie-break (APIs dump SEO junk in body).
  const titleL = title.toLowerCase();
  const descL = description.slice(0, 280).toLowerCase();
  const itTitle =
    /help ?desk|desktop support|it support|support analyst|service desk|tier [12]|end[- ]user support|technical support|sysadmin|system administrator|network support|computer support|desktop technician|it technician|pc support/.test(
      titleL,
    );
  const salesTitle =
    /\bsales\b|account manager|key account|territory manager|channel manager|b2b|business development|sales analyst|sales admin|sales assistant|sales support|inside sales|account executive|sales operations|sales strategy/.test(
      titleL,
    );
  if (itTitle && !salesTitle) return "it";
  if (salesTitle && !itTitle) return "sales";
  if (itTitle) return "it";
  if (salesTitle) return "sales";
  const itDesc =
    /help ?desk|desktop support|it support|service desk|end[- ]user support/.test(
      descL,
    );
  const salesDesc =
    /\bsales\b|account executive|key account|inside sales/.test(descL);
  if (itDesc && !salesDesc) return "it";
  if (salesDesc && !itDesc) return "sales";
  return null;
}

function isFullTime(employmentType: string): boolean {
  return (
    /full[- ]?time/i.test(employmentType) ||
    employmentType === "full_time" ||
    employmentType === ""
  );
}

type SoftFilters = {
  requireSalary: boolean;
};

function passesFilters(
  job: Omit<JobRecord, "decision" | "foundAt" | "decidedAt">,
  profile: Profile,
  soft: SoftFilters,
): boolean {
  if (soft.requireSalary && profile.filters.requireBaseSalary && job.baseSalaryUsd == null) {
    return false;
  }
  if (
    job.baseSalaryUsd != null &&
    job.baseSalaryUsd < profile.filters.minBaseSalaryUsd
  ) {
    return false;
  }
  if (!isFullTime(job.employmentType)) return false;
  if (!matchesGeo(job.location, job.remote, profile)) return false;
  return true;
}

type LiveRaw = {
  source: string;
  externalId: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  employmentType: string;
  salaryText: string;
  description: string;
  url: string;
};

async function fetchJson(url: string): Promise<{ ok: boolean; status: number; body: unknown; error?: string }> {
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": UA },
    });
    if (!response.ok) {
      return { ok: false, status: response.status, body: null, error: `HTTP ${response.status}` };
    }
    return { ok: true, status: response.status, body: await response.json() };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      body: null,
      error: err instanceof Error ? err.message : "fetch failed",
    };
  }
}

async function fetchRemotive(query: string): Promise<LiveRaw[]> {
  const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(query)}&limit=50`;
  const res = await fetchJson(url);
  if (!res.ok || !res.body || typeof res.body !== "object") return [];
  const jobs = (res.body as { jobs?: unknown }).jobs;
  if (!Array.isArray(jobs)) return [];
  return jobs.map((j) => {
    const row = j as Record<string, unknown>;
    return {
      source: "remotive",
      externalId: String(row.id ?? ""),
      title: String(row.title ?? ""),
      company: String(row.company_name ?? ""),
      location: String(row.candidate_required_location || "Remote"),
      remote: true,
      employmentType: String(row.job_type || "full_time"),
      salaryText: String(row.salary || ""),
      description: String(row.description || ""),
      url: String(row.url || ""),
    };
  });
}

/** RemoteOK public API — first element is a legal notice object. */
async function fetchRemoteOk(query: string): Promise<LiveRaw[]> {
  const res = await fetchJson("https://remoteok.com/api");
  if (!res.ok || !Array.isArray(res.body)) return [];
  const q = query.toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  const out: LiveRaw[] = [];
  for (const item of res.body as unknown[]) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    if (row.legal !== undefined || !row.id || !row.position) continue;
    const title = String(row.position);
    const tags = Array.isArray(row.tags) ? row.tags.map(String).join(" ") : "";
    // Title+tags only — full description matches too many false positives.
    const hay = `${title} ${tags}`.toLowerCase();
    if (terms.length && !terms.some((t) => hay.includes(t))) continue;
    const salaryMin = typeof row.salary_min === "number" ? row.salary_min : null;
    const salaryMax = typeof row.salary_max === "number" ? row.salary_max : null;
    const salaryText =
      salaryMin != null
        ? `$${salaryMin}${salaryMax != null ? ` - $${salaryMax}` : ""}`
        : "";
    out.push({
      source: "remoteok",
      externalId: String(row.id),
      title,
      company: String(row.company || "RemoteOK"),
      location: String(row.location || "Remote"),
      remote: true,
      employmentType: "full_time",
      salaryText,
      description: String(row.description || tags),
      url: String(row.url || row.apply_url || `https://remoteok.com/remote-jobs/${row.id}`),
    });
    if (out.length >= 40) break;
  }
  return out;
}

/** Arbeitnow public job board API. */
async function fetchArbeitnow(query: string): Promise<LiveRaw[]> {
  const url = `https://www.arbeitnow.com/api/job-board-api?search=${encodeURIComponent(query)}`;
  const res = await fetchJson(url);
  if (!res.ok || !res.body || typeof res.body !== "object") return [];
  const data = (res.body as { data?: unknown }).data;
  if (!Array.isArray(data)) return [];
  return data.slice(0, 40).map((j) => {
    const row = j as Record<string, unknown>;
    const remote = Boolean(row.remote);
    return {
      source: "arbeitnow",
      externalId: String(row.slug || row.url || row.title),
      title: String(row.title ?? ""),
      company: String(row.company_name ?? ""),
      location: String(row.location || (remote ? "Remote" : "")),
      remote,
      employmentType: Array.isArray(row.job_types)
        ? String(row.job_types[0] || "full_time")
        : "full_time",
      salaryText: "",
      description: String(row.description || ""),
      url: String(row.url || ""),
    };
  });
}

function demoCatalog(track: Track): JobRecord[] {
  const now = new Date().toISOString();
  const tag = "[DEMO]";
  if (track === "sales") {
    return [
      {
        id: slugId(["demo", "sales", "1"]),
        track: "sales",
        title: `${tag} Key Account Manager`,
        company: "Demo Co (não é vaga real)",
        location: "Orlando, FL",
        remote: false,
        employmentType: "full-time",
        baseSalaryUsd: 72000,
        url: "https://example.com/demo/sales",
        source: "demo",
        description: "Vaga demonstrativa. Fontes ao vivo falharam ou não passaram nos filtros.",
        decision: "pending",
        foundAt: now,
      },
    ];
  }
  return [
    {
      id: slugId(["demo", "it", "1"]),
      track: "it",
      title: `${tag} Desktop Support Specialist`,
      company: "Demo Co (não é vaga real)",
      location: "Davenport, FL",
      remote: false,
      employmentType: "full-time",
      baseSalaryUsd: 55000,
      url: "https://example.com/demo/it",
      source: "demo",
      description: "Vaga demonstrativa. Fontes ao vivo falharam ou não passaram nos filtros.",
      decision: "pending",
      foundAt: now,
    },
  ];
}

function toJob(
  raw: LiveRaw,
  track: Track,
  profile: Profile,
): Omit<JobRecord, "decision" | "foundAt" | "decidedAt"> | null {
  const salary =
    parseSalary(raw.salaryText) ?? parseSalary(raw.description);
  return {
    id: slugId([raw.source, raw.externalId, raw.title, raw.company]),
    track,
    title: raw.title,
    company: raw.company,
    location: raw.location || (raw.remote ? "Remote" : profile.filters.geo.city),
    remote: raw.remote,
    employmentType: raw.employmentType || "full_time",
    baseSalaryUsd: salary,
    url: raw.url,
    source: raw.source,
    description: raw.description.slice(0, 4000),
  };
}

function boardSearchLinks(query: string, profile: Profile): string[] {
  const q = encodeURIComponent(query);
  const loc = encodeURIComponent(
    `${profile.filters.geo.city}, ${profile.filters.geo.state}`,
  );
  return [
    `https://www.indeed.com/jobs?q=${q}&l=${loc}`,
    `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${loc}`,
    `https://www.ziprecruiter.com/jobs-search?search=${q}&location=${loc}`,
    `https://www.glassdoor.com/Job/jobs.htm?sc.keyword=${q}`,
    `https://www.dice.com/jobs?q=${q}&location=${loc}`,
  ];
}

export async function searchJobs(args: {
  profile: Profile;
  track?: Track;
  query?: string;
}): Promise<{
  jobs: JobRecord[];
  source: string;
  note?: string;
  boardLinks?: string[];
  liveCount: number;
  demo: boolean;
}> {
  const tracks: Track[] = args.track
    ? [args.track]
    : [...DEFAULT_FILTERS.tracks];
  const collected: JobRecord[] = [];
  const errors: string[] = [];
  const sourcesUsed = new Set<string>();

  for (const track of tracks) {
    const query =
      args.query?.trim() ||
      (track === "sales"
        ? "sales account manager"
        : "help desk desktop support");

    const [remotive, remoteok, arbeitnow] = await Promise.all([
      fetchRemotive(query).catch((e) => {
        errors.push(`remotive:${e}`);
        return [] as LiveRaw[];
      }),
      fetchRemoteOk(query).catch((e) => {
        errors.push(`remoteok:${e}`);
        return [] as LiveRaw[];
      }),
      fetchArbeitnow(query).catch((e) => {
        errors.push(`arbeitnow:${e}`);
        return [] as LiveRaw[];
      }),
    ]);

    const pool = [...remotive, ...remoteok, ...arbeitnow];
    if (pool.length === 0) {
      errors.push(`${track}:nenhuma fonte retornou dados`);
    }

    const strict: JobRecord[] = [];
    const relaxed: JobRecord[] = [];

    for (const raw of pool) {
      const classified = classifyTrack(raw.title, raw.description);
      if (!classified || classified !== track) continue;
      const candidate = toJob(raw, classified, args.profile);
      if (!candidate) continue;
      if (passesFilters(candidate, args.profile, { requireSalary: true })) {
        strict.push({
          ...candidate,
          decision: "pending",
          foundAt: new Date().toISOString(),
        });
        sourcesUsed.add(raw.source);
      } else if (passesFilters(candidate, args.profile, { requireSalary: false })) {
        relaxed.push({
          ...candidate,
          decision: "pending",
          foundAt: new Date().toISOString(),
        });
        sourcesUsed.add(raw.source);
      }
    }

    const chosen = strict.length > 0 ? strict : relaxed;
    collected.push(...chosen);

    if (chosen.length === 0) {
      collected.push(...demoCatalog(track));
    }
  }

  const dedup = new Map<string, JobRecord>();
  for (const job of collected) dedup.set(job.id, job);
  const jobs = [...dedup.values()];
  const liveCount = jobs.filter((j) => j.source !== "demo").length;
  const demo = liveCount === 0;
  const boardLinks = boardSearchLinks(
    args.query?.trim() || "sales OR IT support",
    args.profile,
  );

  let note: string | undefined;
  if (demo) {
    note =
      "Nenhuma vaga ao vivo passou nos filtros agora. Mostrando itens [DEMO] apenas para o fluxo. Links Indeed/LinkedIn/ZipRecruiter/Glassdoor/Dice estão em boardLinks. " +
      (errors.length ? `Detalhe: ${errors.slice(0, 3).join("; ")}` : "");
  } else if (jobs.some((j) => j.source === "demo")) {
    note =
      "Mistura: vagas ao vivo + [DEMO] onde um track não teve match. Prefira IDs sem [DEMO].";
  } else {
    note = `Fontes ao vivo: ${[...sourcesUsed].join(", ") || "ok"}. Indeed/LinkedIn/etc. não têm API pública gratuita — use boardLinks para abrir buscas reais nesses sites.`;
  }

  return {
    jobs,
    source: demo ? "demo" : [...sourcesUsed].sort().join("+"),
    note,
    boardLinks,
    liveCount,
    demo,
  };
}
