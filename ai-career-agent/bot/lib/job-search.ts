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

function matchesGeo(location: string, remote: boolean, profile: Profile): boolean {
  if (remote && profile.filters.geo.includeRemote) return true;
  const hay = location.toLowerCase();
  const needles = [
    profile.filters.geo.city,
    profile.filters.geo.state,
    "orlando",
    ...profile.filters.geo.nearby,
  ].map((s) => s.toLowerCase());
  return needles.some((n) => hay.includes(n));
}

function parseSalary(text: string): number | null {
  const yearly = text.match(/\$\s?(\d{2,3})[,.]?(\d{3})\s*(?:-|to)?\s*(?:\$\s?)?(\d{2,3})?[,.]?(\d{3})?/i);
  if (yearly) {
    const low = Number(`${yearly[1]}${yearly[2]}`);
    if (Number.isFinite(low)) return low;
  }
  const k = text.match(/\$\s?(\d{2,3})\s?k/i);
  if (k) {
    const n = Number(k[1]) * 1000;
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function classifyTrack(title: string, _profile: Profile): Track | null {
  const t = title.toLowerCase();
  const it =
    /help ?desk|desktop support|it support|support analyst|service desk|tier [12]|end[- ]user support|technical support/.test(
      t,
    );
  const sales =
    /\bsales\b|account manager|key account|territory manager|channel manager|b2b|business development|sales analyst|sales admin|sales assistant|sales support/.test(
      t,
    );
  if (it && !sales) return "it";
  if (sales && !it) return "sales";
  if (it) return "it";
  if (sales) return "sales";
  return null;
}

function passesFilters(
  job: Omit<JobRecord, "decision" | "foundAt" | "decidedAt">,
  profile: Profile,
): boolean {
  if (profile.filters.requireBaseSalary && job.baseSalaryUsd == null) return false;
  if (
    job.baseSalaryUsd != null &&
    job.baseSalaryUsd < profile.filters.minBaseSalaryUsd
  ) {
    return false;
  }
  if (!/full[- ]?time/i.test(job.employmentType) && job.employmentType !== "full_time") {
    return false;
  }
  if (!matchesGeo(job.location, job.remote, profile)) return false;
  return true;
}

type RemotiveJob = {
  id: number;
  url: string;
  title: string;
  company_name: string;
  candidate_required_location: string;
  description: string;
  job_type: string;
  salary: string;
};

type RemotiveFetchResult = {
  jobs: RemotiveJob[];
  status: number;
  error?: string;
};

async function fetchRemotive(query: string): Promise<RemotiveFetchResult> {
  // Remotive returns 403 without a browser-like User-Agent.
  const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(query)}&limit=20`;
  try {
    const response = await fetch(url, {
      headers: {
        accept: "application/json",
        "user-agent":
          "ai-career-agent/1.0 (+https://github.com/mgturqueti/h2mprotection)",
      },
    });
    if (!response.ok) {
      return {
        jobs: [],
        status: response.status,
        error: `Remotive HTTP ${response.status}`,
      };
    }
    const body = (await response.json()) as { jobs?: RemotiveJob[] };
    return {
      jobs: Array.isArray(body.jobs) ? body.jobs : [],
      status: response.status,
    };
  } catch (err) {
    return {
      jobs: [],
      status: 0,
      error: err instanceof Error ? err.message : "Remotive fetch failed",
    };
  }
}

function fallbackCatalog(track: Track): JobRecord[] {
  const now = new Date().toISOString();
  if (track === "sales") {
    return [
      {
        id: slugId(["fallback", "sales", "orlando-key-account"]),
        track: "sales",
        title: "Key Account Manager",
        company: "Central Florida Logistics Co",
        location: "Orlando, FL",
        remote: false,
        employmentType: "full-time",
        baseSalaryUsd: 72000,
        url: "https://example.com/jobs/key-account-orlando",
        source: "fallback",
        description:
          "Manage B2B key accounts in the Orlando metro. Full-time. Base salary $72,000 plus commission.",
        decision: "pending",
        foundAt: now,
      },
      {
        id: slugId(["fallback", "sales", "remote-sales-analyst"]),
        track: "sales",
        title: "Sales Analyst (Remote)",
        company: "Sunbelt Channel Partners",
        location: "Remote - USA",
        remote: true,
        employmentType: "full-time",
        baseSalaryUsd: 65000,
        url: "https://example.com/jobs/sales-analyst-remote",
        source: "fallback",
        description:
          "Remote full-time Sales Analyst supporting territory managers. Base $65k.",
        decision: "pending",
        foundAt: now,
      },
    ];
  }
  return [
    {
      id: slugId(["fallback", "it", "desktop-support-davenport"]),
      track: "it",
      title: "Desktop Support Specialist",
      company: "Orlando Health Tech Desk",
      location: "Davenport, FL",
      remote: false,
      employmentType: "full-time",
      baseSalaryUsd: 55000,
      url: "https://example.com/jobs/desktop-support-davenport",
      source: "fallback",
      description:
        "Tier 1/2 desktop support for clinic sites near Davenport/Orlando. Full-time. Base $55,000.",
      decision: "pending",
      foundAt: now,
    },
    {
      id: slugId(["fallback", "it", "remote-helpdesk"]),
      track: "it",
      title: "IT Help Desk Analyst",
      company: "RemoteFirst Support",
      location: "Remote - Florida",
      remote: true,
      employmentType: "full-time",
      baseSalaryUsd: 52000,
      url: "https://example.com/jobs/helpdesk-remote-fl",
      source: "fallback",
      description:
        "Remote full-time help desk covering Windows endpoints. Base salary $52k.",
      decision: "pending",
      foundAt: now,
    },
  ];
}

export async function searchJobs(args: {
  profile: Profile;
  track?: Track;
  query?: string;
}): Promise<{ jobs: JobRecord[]; source: string; note?: string }> {
  const tracks: Track[] = args.track
    ? [args.track]
    : [...DEFAULT_FILTERS.tracks];
  const collected: JobRecord[] = [];
  let usedLive = false;
  let note: string | undefined;

  for (const track of tracks) {
    const query =
      args.query?.trim() ||
      (track === "sales"
        ? "sales account manager"
        : "IT support help desk desktop");

    const remotive = await fetchRemotive(query);
    if (remotive.error) {
      note = `Live Remotive search failed (${remotive.error}); using local fallback catalog.`;
    }
    for (const raw of remotive.jobs) {
      const classified = classifyTrack(raw.title, args.profile);
      if (!classified || classified !== track) continue;
      const salary =
        parseSalary(raw.salary || "") ?? parseSalary(raw.description || "");
      const remote = true;
      const candidate = {
        id: slugId(["remotive", String(raw.id), raw.title, raw.company_name]),
        track: classified,
        title: raw.title,
        company: raw.company_name,
        location: raw.candidate_required_location || "Remote",
        remote,
        employmentType: raw.job_type || "full-time",
        baseSalaryUsd: salary,
        url: raw.url,
        source: "remotive",
        description: (raw.description || "").slice(0, 4000),
      };
      if (!passesFilters(candidate, args.profile)) continue;
      collected.push({
        ...candidate,
        decision: "pending",
        foundAt: new Date().toISOString(),
      });
      usedLive = true;
    }

    if (collected.filter((j) => j.track === track).length === 0) {
      collected.push(...fallbackCatalog(track));
      note =
        note ??
        "No live matches after filters (base salary required ≥ US$50k, full-time, geo/remote); seeded fallback catalog so playground search still works.";
    }
  }

  const dedup = new Map<string, JobRecord>();
  for (const job of collected) dedup.set(job.id, job);
  return {
    jobs: [...dedup.values()],
    source: usedLive ? "remotive+filters" : "fallback",
    note,
  };
}
