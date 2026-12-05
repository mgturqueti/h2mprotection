import {
  CANDIDATE,
  DEFAULT_FILTERS,
  DEFAULT_RESUMES,
  type ApplicationRecord,
  type JobRecord,
  type Profile,
  type Track,
} from "./defaults.js";

/** Minimal host.kv surface used by career tools. */
export type CareerKv = {
  get(key: string): Promise<unknown>;
  put(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<void>;
};

export const KEYS = {
  profile: "profile",
  resume: (track: Track) => `resume:${track}`,
  job: (id: string) => `job:${id}`,
  pendingJobs: "jobs:pending",
  approvedJobs: "jobs:approved",
  applicationsIndex: "applications:index",
  application: (id: string) => `application:${id}`,
  seeded: "defaults:seeded",
} as const;

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

export async function ensureDefaults(kv: CareerKv): Promise<Profile> {
  const seeded = await kv.get(KEYS.seeded);
  if (!seeded) {
    const profile: Profile = {
      candidate: { ...CANDIDATE },
      filters: structuredClone(DEFAULT_FILTERS),
      updatedAt: new Date().toISOString(),
    };
    await kv.put(KEYS.profile, profile);
    await kv.put(KEYS.resume("sales"), DEFAULT_RESUMES.sales);
    await kv.put(KEYS.resume("it"), DEFAULT_RESUMES.it);
    await kv.put(KEYS.pendingJobs, []);
    await kv.put(KEYS.approvedJobs, []);
    await kv.put(KEYS.applicationsIndex, []);
    await kv.put(KEYS.seeded, { at: profile.updatedAt });
    return profile;
  }

  const existing = await kv.get(KEYS.profile);
  if (existing && typeof existing === "object") {
    return existing as Profile;
  }

  const profile: Profile = {
    candidate: { ...CANDIDATE },
    filters: structuredClone(DEFAULT_FILTERS),
    updatedAt: new Date().toISOString(),
  };
  await kv.put(KEYS.profile, profile);
  return profile;
}

export async function getProfile(kv: CareerKv): Promise<Profile> {
  return ensureDefaults(kv);
}

export type ProfilePatch = {
  telegramChatId?: string;
  resumeSales?: string;
  resumeIt?: string;
  candidate?: Partial<Profile["candidate"]>;
  minBaseSalaryUsd?: number;
  includeRemote?: boolean;
  city?: string;
  state?: string;
  radiusMiles?: number;
};

export async function saveProfile(
  kv: CareerKv,
  patch: ProfilePatch,
): Promise<Profile> {
  const current = await ensureDefaults(kv);
  const next: Profile = {
    ...current,
    candidate: { ...current.candidate, ...(patch.candidate ?? {}) },
    filters: {
      ...current.filters,
      minBaseSalaryUsd:
        patch.minBaseSalaryUsd ?? current.filters.minBaseSalaryUsd,
      geo: {
        ...current.filters.geo,
        city: patch.city ?? current.filters.geo.city,
        state: patch.state ?? current.filters.geo.state,
        radiusMiles: patch.radiusMiles ?? current.filters.geo.radiusMiles,
        includeRemote: patch.includeRemote ?? current.filters.geo.includeRemote,
      },
    },
    telegramChatId: patch.telegramChatId ?? current.telegramChatId,
    updatedAt: new Date().toISOString(),
  };
  await kv.put(KEYS.profile, next);
  if (typeof patch.resumeSales === "string") {
    await kv.put(KEYS.resume("sales"), patch.resumeSales);
  }
  if (typeof patch.resumeIt === "string") {
    await kv.put(KEYS.resume("it"), patch.resumeIt);
  }
  return next;
}

export async function getResume(kv: CareerKv, track: Track): Promise<string> {
  await ensureDefaults(kv);
  const value = await kv.get(KEYS.resume(track));
  return typeof value === "string" ? value : DEFAULT_RESUMES[track];
}

export async function putJob(kv: CareerKv, job: JobRecord): Promise<void> {
  await kv.put(KEYS.job(job.id), job);
  if (job.decision === "pending") {
    const pending = asStringArray(await kv.get(KEYS.pendingJobs));
    if (!pending.includes(job.id)) {
      pending.push(job.id);
      await kv.put(KEYS.pendingJobs, pending);
    }
  }
}

export async function getJob(
  kv: CareerKv,
  id: string,
): Promise<JobRecord | undefined> {
  const value = await kv.get(KEYS.job(id));
  if (!value || typeof value !== "object") return undefined;
  return value as JobRecord;
}

export async function listPendingJobs(kv: CareerKv): Promise<JobRecord[]> {
  await ensureDefaults(kv);
  const ids = asStringArray(await kv.get(KEYS.pendingJobs));
  const jobs: JobRecord[] = [];
  for (const id of ids) {
    const job = await getJob(kv, id);
    if (job && job.decision === "pending") jobs.push(job);
  }
  return jobs;
}

export async function decideJob(
  kv: CareerKv,
  id: string,
  decision: "approved" | "rejected",
): Promise<{ ok: true; job: JobRecord } | { ok: false; error: string }> {
  const job = await getJob(kv, id);
  if (!job) return { ok: false, error: `Job ${id} not found` };
  const next: JobRecord = {
    ...job,
    decision,
    decidedAt: new Date().toISOString(),
  };
  await kv.put(KEYS.job(id), next);
  const pending = asStringArray(await kv.get(KEYS.pendingJobs)).filter(
    (x) => x !== id,
  );
  await kv.put(KEYS.pendingJobs, pending);
  let approved = asStringArray(await kv.get(KEYS.approvedJobs)).filter(
    (x) => x !== id,
  );
  if (decision === "approved" && !approved.includes(id)) {
    approved = [...approved, id];
  }
  await kv.put(KEYS.approvedJobs, approved);
  return { ok: true, job: next };
}

export async function listApprovedJobs(kv: CareerKv): Promise<JobRecord[]> {
  await ensureDefaults(kv);
  const ids = asStringArray(await kv.get(KEYS.approvedJobs));
  const jobs: JobRecord[] = [];
  for (const id of ids) {
    const job = await getJob(kv, id);
    if (job && job.decision === "approved") jobs.push(job);
  }
  return jobs;
}

export async function putApplication(
  kv: CareerKv,
  app: ApplicationRecord,
): Promise<void> {
  await kv.put(KEYS.application(app.id), app);
  const index = asStringArray(await kv.get(KEYS.applicationsIndex));
  if (!index.includes(app.id)) {
    index.push(app.id);
    await kv.put(KEYS.applicationsIndex, index);
  }
}

export async function getApplication(
  kv: CareerKv,
  id: string,
): Promise<ApplicationRecord | undefined> {
  const value = await kv.get(KEYS.application(id));
  if (!value || typeof value !== "object") return undefined;
  return value as ApplicationRecord;
}

export async function listApplications(
  kv: CareerKv,
  track?: Track,
): Promise<ApplicationRecord[]> {
  await ensureDefaults(kv);
  const ids = asStringArray(await kv.get(KEYS.applicationsIndex));
  const apps: ApplicationRecord[] = [];
  for (const id of ids) {
    const app = await getApplication(kv, id);
    if (!app) continue;
    if (track && app.track !== track) continue;
    apps.push(app);
  }
  apps.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return apps;
}

export function isApproved(job: JobRecord | undefined): boolean {
  return job?.decision === "approved";
}
