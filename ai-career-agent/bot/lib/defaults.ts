import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const resumeDir = join(here, "../sandbox/workspace/resumes");

function readResume(name: "sales" | "it"): string {
  try {
    return readFileSync(join(resumeDir, `${name}.md`), "utf8");
  } catch {
    return `# MAICON TURQUETI — ${name === "sales" ? "Sales" : "IT"} resume\n\n(seed missing; call save_profile to store resume text)\n`;
  }
}

export const CANDIDATE = {
  name: "Maicon Turqueti",
  location: "Davenport, FL",
  phone: "407 375-6268",
  email: "maiconturqueti@gmail.com",
} as const;

export const DEFAULT_FILTERS = {
  tracks: ["sales", "it"] as const,
  employmentType: "full-time" as const,
  minBaseSalaryUsd: 50_000,
  requireBaseSalary: true,
  geo: {
    city: "Davenport",
    state: "FL",
    radiusMiles: 30,
    includeRemote: true,
    nearby: ["Orlando", "Kissimmee", "Winter Haven", "Lakeland"],
  },
  salesTitles: [
    "Sales Support",
    "Key Account",
    "Sales Manager",
    "Sales Assistant",
    "Sales Admin",
    "Sales Analyst",
    "Channel Manager",
    "Territory Manager",
    "B2B Sales",
  ],
  itTitles: [
    "IT Support",
    "Desktop Support",
    "Help Desk",
    "Helpdesk",
    "Customer Service IT",
    "IT Support Analyst",
    "Support Specialist",
  ],
};

export const DEFAULT_RESUMES = {
  sales: readResume("sales"),
  it: readResume("it"),
} as const;

export type Track = "sales" | "it";
export type JobDecision = "pending" | "approved" | "rejected";
export type ApplicationStatus =
  | "queued"
  | "optimizing"
  | "applying"
  | "submitted"
  | "interview"
  | "rejected"
  | "offer"
  | "withdrawn";

export type Profile = {
  candidate: typeof CANDIDATE;
  filters: typeof DEFAULT_FILTERS;
  telegramChatId?: string;
  updatedAt: string;
};

export type JobRecord = {
  id: string;
  track: Track;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  employmentType: string;
  baseSalaryUsd: number | null;
  url: string;
  source: string;
  description: string;
  decision: JobDecision;
  decidedAt?: string;
  foundAt: string;
};

export type ApplicationRecord = {
  id: string;
  jobId: string;
  track: Track;
  company: string;
  title: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
  nextSteps: string;
  notes?: string;
  optimizedResumePath?: string;
};
