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

/** Central FL metro (~30mi of Davenport / Orlando). Not statewide FL / not US-wide. */
const FL_METRO_CITIES = [
  "davenport",
  "orlando",
  "kissimmee",
  "winter haven",
  "lakeland",
  "celebration",
  "clermont",
  "haines city",
  "poinciana",
  "st cloud",
  "saint cloud",
  "winter garden",
  "ocoee",
  "apopka",
  "sanford",
  "altamonte",
  "lake buena vista",
  "four corners",
  "winter park",
  "maitland",
  "oviedo",
  "casselberry",
  "longwood",
  "windermere",
  "champions gate",
  "championsgate",
  "reunion",
  "loughman",
] as const;

/** 2-letter codes excluding FL — matched only as geo tokens (after comma / trailing). */
const OTHER_STATE_CODES =
  "al|ak|az|ar|ca|co|ct|dc|de|ga|hi|ia|id|il|in|ks|ky|la|ma|md|me|mi|mn|mo|ms|mt|nc|nd|ne|nh|nj|nm|nv|ny|oh|ok|or|pa|ri|sc|sd|tn|tx|ut|va|vt|wa|wi|wv|wy";

/** Full US state/territory names excluding Florida. */
const OTHER_STATE_NAMES =
  /\b(?:alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new\s+hampshire|new\s+jersey|new\s+mexico|new\s+york|north\s+carolina|north\s+dakota|ohio|oklahoma|oregon|pennsylvania|rhode\s+island|south\s+carolina|south\s+dakota|tennessee|texas|utah|vermont|virginia|washington|west\s+virginia|wisconsin|wyoming|district\s+of\s+columbia|puerto\s+rico)\b/i;

/** Normalize punctuation so "St. Cloud" → "st cloud". */
export function normalizeLocation(location: string): string {
  return location
    .toLowerCase()
    .replace(/[./_]+/g, " ")
    .replace(/,/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

function isFlorida(hay: string): boolean {
  return /\bflorida\b/.test(hay) || /(?:^|,\s*|\s)fl(?:\s+\d{5}(?:-\d{4})?)?\s*$/.test(hay) || /,\s*fl\b/.test(hay);
}

/**
 * True when hay has a non-FL state code used as a place token.
 * Avoids English words: "in", "or", "ok" mid-phrase (e.g. "jobs in Kissimmee").
 */
function hasOtherStateCode(hay: string): boolean {
  // ", XX" anywhere, or trailing " XX" / " XX 12345"
  const re = new RegExp(
    `(?:,\\s*(?:${OTHER_STATE_CODES})\\b|(?:^|\\s)(?:${OTHER_STATE_CODES})(?:\\s+\\d{5}(?:-\\d{4})?)?\\s*$)`,
    "i",
  );
  return re.test(hay);
}

function hasOtherStateName(hay: string): boolean {
  return OTHER_STATE_NAMES.test(hay);
}

function metroCities(profile: Profile): string[] {
  return [
    profile.filters.geo.city,
    ...profile.filters.geo.nearby,
    ...FL_METRO_CITIES,
  ].map((s) => normalizeLocation(s));
}

/**
 * Geo gate: Remote (trusted flag) OR on-site inside Davenport/Orlando ~30mi metro.
 * Rejects bare "United States" / "USA" / other-state cities that previously leaked in.
 */
export function matchesGeo(
  location: string,
  remote: boolean,
  profile: Profile,
): boolean {
  if (remote && profile.filters.geo.includeRemote) return true;
  const hay = normalizeLocation(location);
  if (!hay) return false;
  if (
    /^(united states|usa|us only|u s|us|americas|north america|worldwide|anywhere|remote)$/i.test(
      hay,
    )
  ) {
    return false;
  }
  const fl = isFlorida(hay);
  const otherState = !fl && (hasOtherStateName(hay) || hasOtherStateCode(hay));
  // Explicit out-of-area state → reject before city match (blocks Davenport IA / Sanford NC).
  if (otherState) return false;

  const cities = metroCities(profile);
  const hit = cities.some((city) => {
    if (city.length < 3) return false;
    return new RegExp(`\\b${city.replace(/\s+/g, "\\s+")}\\b`, "i").test(hay);
  });
  return hit;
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
  const hourly = t.match(
    /\$\s?(\d+(?:\.\d+)?)\s*(?:-|to)?\s*(?:\$\s?)?(\d+(?:\.\d+)?)?\s*(?:\/\s*h(?:ou)?r|an\s+hour|per\s+hour|hourly)\b/i,
  );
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


const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

async function fetchText(
  url: string,
  accept = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
): Promise<{ ok: boolean; status: number; text: string; error?: string }> {
  try {
    const response = await fetch(url, {
      headers: {
        accept,
        "accept-language": "en-US,en;q=0.9",
        "user-agent": BROWSER_UA,
      },
      redirect: "follow",
    });
    const text = await response.text();
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        text,
        error: `HTTP ${response.status}`,
      };
    }
    return { ok: true, status: response.status, text };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      text: "",
      error: err instanceof Error ? err.message : "fetch failed",
    };
  }
}

function decodeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function titleFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => (w.length <= 3 ? w.toUpperCase() : w[0]!.toUpperCase() + w.slice(1)))
    .join(" ");
}

/** Whole-word remote workplace — not "remote desktop" / "remote-desktop". */
function isRemoteWorkplace(...parts: string[]): boolean {
  return parts.some((p) => {
    const s = p.replace(/[_-]+/g, " ");
    return /\bremote\b/i.test(s) && !/\bremote\s+desktop\b/i.test(s);
  });
}

/** Parse LinkedIn /jobs/view/{title}-at-{company}-{id} guest URLs. */
function parseLinkedInViewUrl(
  url: string,
  cardLocation?: string,
): LiveRaw | null {
  const clean = decodeHtml(url).split("?")[0]!;
  const m = clean.match(/\/jobs\/view\/([^/?#]+)/i);
  if (!m) return null;
  const slug = decodeURIComponent(m[1]!);
  const idMatch = slug.match(/-(\d{6,})$/);
  if (!idMatch) return null;
  const id = idMatch[1]!;
  const body = slug.slice(0, -(id.length + 1));
  const at = body.lastIndexOf("-at-");
  let titleSlug = body;
  let companySlug = "LinkedIn";
  if (at >= 0) {
    titleSlug = body.slice(0, at);
    companySlug = body.slice(at + 4) || "LinkedIn";
  }
  const title = titleFromSlug(titleSlug);
  const company = titleFromSlug(companySlug);
  const locFromCard = cardLocation?.trim() || "";
  const remote = isRemoteWorkplace(locFromCard, titleSlug, companySlug);
  return {
    source: "linkedin",
    externalId: id,
    title,
    company,
    // Never invent "United States" — that broke the geo gate. Prefer card loc or Remote.
    location: remote ? "Remote" : locFromCard || "",
    remote,
    employmentType: "full_time",
    salaryText: "",
    description: `LinkedIn guest listing: ${title} at ${company}`,
    url: clean.includes(id) ? clean : `https://www.linkedin.com/jobs/view/${id}`,
  };
}

/**
 * LinkedIn public/guest job search HTML (no login cookies).
 * Legal guest pages only — no CAPTCHA bypass.
 */
async function fetchLinkedInGuest(
  query: string,
  location: string,
  opts?: { remote?: boolean },
): Promise<{ jobs: LiveRaw[]; error?: string }> {
  const params = new URLSearchParams({
    keywords: query,
    location,
    f_JT: "F", // full-time
    sortBy: "DD",
  });
  if (opts?.remote) params.set("f_WT", "2");
  const url = `https://www.linkedin.com/jobs/search/?${params.toString()}`;
  const res = await fetchText(url);
  if (!res.ok) {
    return { jobs: [], error: `linkedin:${res.error}` };
  }
  if (/authwall|challenge|captcha|security verification/i.test(res.text) && !/jobs\/view/i.test(res.text)) {
    return { jobs: [], error: "linkedin:blocked_or_authwall" };
  }
  // Take markup AFTER each view href until the next view href (do NOT stop at the
  // first </div> — that closes the media block before job-search-card__location).
  const out: LiveRaw[] = [];
  const seen = new Set<string>();
  const hrefRe =
    /href="(https:\/\/www\.linkedin\.com\/jobs\/view\/[^"]+)"/gi;
  const hrefMatches = [...res.text.matchAll(hrefRe)];
  for (let i = 0; i < hrefMatches.length; i++) {
    const hm = hrefMatches[i]!;
    const href = hm[1]!;
    const start = (hm.index ?? 0) + hm[0].length;
    const nextStart = hrefMatches[i + 1]?.index ?? start + 2200;
    const chunk = res.text.slice(start, Math.min(nextStart, start + 2200));
    const cardLoc = decodeHtml(
      (
        chunk.match(
          /job-search-card__location[^>]*>([^<]+)</i,
        )?.[1] ||
        chunk.match(
          /class="[^"]*job-search-card__location[^"]*"[^>]*>([^<]+)</i,
        )?.[1] ||
        chunk.match(
          /data-test(?:-id)?="job-search-card-location"[^>]*>([^<]+)</i,
        )?.[1] ||
        ""
      ).trim(),
    );
    const job = parseLinkedInViewUrl(href, cardLoc || undefined);
    if (!job || seen.has(job.externalId)) continue;
    const countryOnly =
      !job.location.trim() ||
      /^(united states|usa|us only|u\.s\.?|us|americas|north america|worldwide|anywhere)$/i.test(
        job.location.trim(),
      );
    // Remote LinkedIn search (f_WT=2): remote only when card/title says so,
    // or when location is empty/US-wide (guest pages often omit city on remote roles).
    if (opts?.remote) {
      if (job.remote || isRemoteWorkplace(job.location, job.title) || countryOnly) {
        job.remote = true;
        if (countryOnly) job.location = "Remote";
      } else {
        continue;
      }
    } else if (countryOnly) {
      // Local search: never keep bare United States / empty — that leaked nationwide.
      continue;
    }
    seen.add(job.externalId);
    out.push(job);
    if (out.length >= 30) break;
  }
  if (out.length === 0 && opts?.remote) {
    // Bare href fallback only for remote searches — never invent local geo.
    for (const hm of hrefMatches) {
      const job = parseLinkedInViewUrl(hm[1]!);
      if (!job || seen.has(job.externalId)) continue;
      job.remote = true;
      job.location = "Remote";
      seen.add(job.externalId);
      out.push(job);
      if (out.length >= 30) break;
    }
  }
  return { jobs: out, error: out.length ? undefined : "linkedin:no_cards" };
}

/** Indeed public RSS (when not blocked). */
async function fetchIndeedRss(
  query: string,
  location: string,
  radiusMiles: number,
): Promise<{ jobs: LiveRaw[]; error?: string }> {
  const params = new URLSearchParams({
    q: query,
    l: location,
    radius: String(radiusMiles),
    jt: "fulltime",
    sort: "date",
  });
  const url = `https://rss.indeed.com/rss?${params.toString()}`;
  const res = await fetchText(url, "application/rss+xml, application/xml, text/xml, */*");
  if (!res.ok) return { jobs: [], error: `indeed_rss:${res.error}` };
  if (/Security Check|captcha|Cloudflare|Access Denied/i.test(res.text) && !/<item/i.test(res.text)) {
    return { jobs: [], error: "indeed_rss:security_check" };
  }
  const items = [...res.text.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map((m) => m[1]!);
  const out: LiveRaw[] = [];
  for (const item of items) {
    const title = decodeHtml(
      (item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/i)?.[1] ||
        item.match(/<title>(.*?)<\/title>/i)?.[1] ||
        "").trim(),
    );
    const link = decodeHtml(
      (item.match(/<link><!\[CDATA\[(.*?)\]\]><\/link>/i)?.[1] ||
        item.match(/<link>(.*?)<\/link>/i)?.[1] ||
        "").trim(),
    );
    const desc = decodeHtml(
      (item.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i)?.[1] ||
        item.match(/<description>([\s\S]*?)<\/description>/i)?.[1] ||
        "").replace(/<[^>]+>/g, " ").trim(),
    );
    if (!title || !link || !/indeed\.com/i.test(link)) continue;
    // Title often "Role - Company"
    let role = title;
    let company = "Indeed";
    const dash = title.lastIndexOf(" - ");
    if (dash > 0) {
      role = title.slice(0, dash).trim();
      company = title.slice(dash + 3).trim() || company;
    }
    const jk = link.match(/[?&]jk=([a-zA-Z0-9]+)/)?.[1] || link;
    // Workplace from the search location param / title — not query-string false positives.
    const remote =
      /^remote$/i.test(location.trim()) || isRemoteWorkplace(role);
    // Do NOT put the blurb into salaryText — parseSalary would false-positive on $.
    const salaryHint =
      desc.match(
        /\$\s?\d[\d,]*(?:\.\d+)?(?:\s?k)?(?:\s*[-–—to]+\s*\$?\s?\d[\d,]*(?:\.\d+)?(?:\s?k)?)?\s*(?:a\s+year|per\s+year|\/\s*yr|annually|an\s+hour|\/\s*hr|per\s+hour|\/\s*h(?:ou)?r|hourly)/i,
      )?.[0] || "";
    out.push({
      source: "indeed",
      externalId: jk,
      title: role,
      company,
      location: remote ? "Remote" : location,
      remote,
      employmentType: "full_time",
      salaryText: salaryHint,
      description: desc.slice(0, 2000),
      url: link.startsWith("http") ? link : `https://www.indeed.com/viewjob?jk=${jk}`,
    });
    if (out.length >= 30) break;
  }
  return { jobs: out, error: out.length ? undefined : "indeed_rss:empty" };
}

/**
 * Best-effort Indeed HTML search card extraction (public pages only).
 * Graceful empty on bot-block / 401 auth interstitial.
 */
async function fetchIndeedHtml(
  query: string,
  location: string,
  radiusMiles: number,
): Promise<{ jobs: LiveRaw[]; error?: string }> {
  const params = new URLSearchParams({
    q: query,
    l: location,
    radius: String(radiusMiles),
    jt: "fulltime",
    fromage: "14",
    sort: "date",
  });
  const url = `https://www.indeed.com/jobs?${params.toString()}`;
  const res = await fetchText(url);
  if (!res.ok) return { jobs: [], error: `indeed_html:${res.error}` };
  if (/Authenticating|Security Check|captcha|cf-challenge/i.test(res.text) && !/jk=/i.test(res.text)) {
    return { jobs: [], error: "indeed_html:blocked" };
  }
  const out: LiveRaw[] = [];
  const seen = new Set<string>();
  // Mosaic / data-jk cards — parse FORWARD from this jk only (never look behind;
  // lookbehind pulls the previous card's title/company).
  // Indeed repeats data-jk on the in-card title link (same id) before title text —
  // only cut the window at a DIFFERENT data-jk (next job).
  for (const m of res.text.matchAll(/data-jk="([a-zA-Z0-9]+)"/g)) {
    const jk = m[1]!;
    if (seen.has(jk)) continue;
    seen.add(jk);
    const idx = m.index ?? 0;
    const card = res.text.slice(idx, idx + 3500);
    let end = Math.min(card.length, 3000);
    for (const mm of card.matchAll(/\sdata-jk="([a-zA-Z0-9]+)"/g)) {
      if (mm[1] !== jk && typeof mm.index === "number") {
        end = mm.index;
        break;
      }
    }
    const window = card.slice(0, end);
    const title =
      window.match(
        /<h2[^>]*>[\s\S]*?<a[^>]*>[\s\S]*?<span[^>]*title="([^"]+)"/i,
      )?.[1] ||
      window.match(
        /<h2[^>]*>[\s\S]*?<span[^>]*title="([^"]+)"/i,
      )?.[1] ||
      window.match(
        /data-testid="jobTitle"[^>]*>[\s\S]*?<span[^>]*>([^<]{5,120})</i,
      )?.[1] ||
      window.match(/aria-label="([^"]{5,120} job)"/i)?.[1]?.replace(/\s+job$/i, "") ||
      `Indeed job ${jk}`;
    const company =
      window.match(
        /data-testid="company-name"[^>]*>([^<]+)</i,
      )?.[1]?.trim() ||
      window.match(
        /\[itemprop=name\][^>]*>[\s\S]*?>([^<]+)</i,
      )?.[1]?.trim() ||
      window.match(/"companyName":"([^"]+)"/)?.[1] ||
      "Indeed";
    const cardLoc =
      window.match(
        /data-testid="text-location"[^>]*>([^<]+)</i,
      )?.[1]?.trim() ||
      window.match(
        /companyLocation[^>]*>([^<]+)</i,
      )?.[1]?.trim() ||
      "";
    const remote =
      /^remote$/i.test(location.trim()) ||
      isRemoteWorkplace(cardLoc, title);
    out.push({
      source: "indeed",
      externalId: jk,
      title: decodeHtml(title),
      company: decodeHtml(company),
      location: remote
        ? "Remote"
        : decodeHtml(cardLoc) || location,
      remote,
      employmentType: "full_time",
      salaryText: "",
      description: `Indeed public listing ${jk}`,
      url: `https://www.indeed.com/viewjob?jk=${jk}`,
    });
    if (out.length >= 25) break;
  }
  return { jobs: out, error: out.length ? undefined : "indeed_html:no_cards" };
}

async function fetchIndeed(
  query: string,
  profile: Profile,
): Promise<{ jobs: LiveRaw[]; error?: string }> {
  const loc = `${profile.filters.geo.city}, ${profile.filters.geo.state}`;
  const radius = profile.filters.geo.radiusMiles;
  const rssLocal = await fetchIndeedRss(query, loc, radius);
  if (rssLocal.jobs.length) return rssLocal;
  const htmlLocal = await fetchIndeedHtml(query, loc, radius);
  if (htmlLocal.jobs.length) return htmlLocal;
  const rssRemote = await fetchIndeedRss(query, "Remote", radius);
  if (rssRemote.jobs.length) return rssRemote;
  const htmlRemote = await fetchIndeedHtml(query, "Remote", radius);
  if (htmlRemote.jobs.length) return htmlRemote;
  const err =
    [rssLocal.error, htmlLocal.error, rssRemote.error, htmlRemote.error]
      .filter(Boolean)
      .slice(0, 2)
      .join("; ") || "indeed:unavailable";
  return { jobs: [], error: err };
}

async function fetchLinkedIn(
  query: string,
  profile: Profile,
): Promise<{ jobs: LiveRaw[]; error?: string }> {
  const loc = `${profile.filters.geo.city}, ${profile.filters.geo.state}`;
  const local = await fetchLinkedInGuest(query, loc);
  const remote = profile.filters.geo.includeRemote
    ? await fetchLinkedInGuest(query, "United States", { remote: true })
    : { jobs: [] as LiveRaw[] };
  const merged = [...local.jobs, ...remote.jobs];
  const dedup = new Map<string, LiveRaw>();
  for (const j of merged) dedup.set(j.externalId, j);
  const jobs = [...dedup.values()];
  if (jobs.length) return { jobs };
  return {
    jobs: [],
    error: local.error || remote.error || "linkedin:unavailable",
  };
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
  _profile: Profile,
): Omit<JobRecord, "decision" | "foundAt" | "decidedAt"> | null {
  // Only parse dedicated salaryText — never generic description blurbs
  // (Indeed RSS dollars / hourly snippets caused false filter drops).
  const salary = raw.salaryText.trim()
    ? parseSalary(raw.salaryText)
    : null;
  return {
    id: slugId([raw.source, raw.externalId, raw.title, raw.company]),
    track,
    title: raw.title,
    company: raw.company,
    // Never invent the profile city — empty on-site fails matchesGeo.
    location: raw.location.trim() || (raw.remote ? "Remote" : ""),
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
  const radius = profile.filters.geo.radiusMiles;
  return [
    `https://www.indeed.com/jobs?q=${q}&l=${loc}&radius=${radius}&jt=fulltime`,
    `https://www.indeed.com/jobs?q=${q}&l=Remote&jt=fulltime`,
    `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${loc}&f_JT=F`,
    `https://www.linkedin.com/jobs/search/?keywords=${q}&location=United%20States&f_JT=F&f_WT=2`,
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

    const [remotive, remoteok, arbeitnow, indeedPack, linkedinPack] =
      await Promise.all([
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
        fetchIndeed(query, args.profile).catch((e) => {
          errors.push(`indeed:${e}`);
          return { jobs: [] as LiveRaw[], error: String(e) };
        }),
        fetchLinkedIn(query, args.profile).catch((e) => {
          errors.push(`linkedin:${e}`);
          return { jobs: [] as LiveRaw[], error: String(e) };
        }),
      ]);

    if (indeedPack.error) errors.push(indeedPack.error);
    if (linkedinPack.error) errors.push(linkedinPack.error);

    const pool = [
      ...remotive,
      ...remoteok,
      ...arbeitnow,
      ...indeedPack.jobs,
      ...linkedinPack.jobs,
    ];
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
  const boardQuery =
    args.query?.trim() ||
    (tracks.length === 1
      ? tracks[0] === "sales"
        ? "sales account manager"
        : "help desk OR desktop support"
      : "sales OR IT support");
  const boardLinks = boardSearchLinks(boardQuery, args.profile);

  const hasIndeed = jobs.some((j) => j.source === "indeed");
  const hasLinkedIn = jobs.some((j) => j.source === "linkedin");
  let note: string | undefined;
  if (demo) {
    note =
      "Nenhuma vaga ao vivo passou nos filtros agora. Mostrando itens [DEMO] apenas para o fluxo. Use boardLinks (Indeed/LinkedIn). " +
      (errors.length ? `Detalhe: ${errors.slice(0, 4).join("; ")}` : "");
  } else if (jobs.some((j) => j.source === "demo")) {
    note =
      "Mistura: vagas ao vivo + [DEMO] onde um track não teve match. Prefira IDs sem [DEMO].";
  } else {
    const parts = [`Fontes ao vivo: ${[...sourcesUsed].sort().join(", ")}.`];
    if (!hasIndeed) {
      parts.push(
        "Indeed: sem cartões individuais agora (RSS/HTML bloqueados ou vazios neste ambiente) — abra as buscas Indeed em boardLinks.",
      );
    }
    if (!hasLinkedIn) {
      parts.push(
        "LinkedIn: guest search sem cartões (authwall/rate-limit) — use boardLinks LinkedIn.",
      );
    }
    if (errors.length) {
      parts.push(`Avisos: ${errors.slice(0, 4).join("; ")}`);
    }
    note = parts.join(" ");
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
