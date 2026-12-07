/**
 * Unit-style geo assertions for matchesGeo (Bugbot / Maicon FL metro).
 * Run: npx tsx scripts/geo-smoke.ts
 */
import { matchesGeo, normalizeLocation } from "../bot/lib/job-search.ts";
import { CANDIDATE, DEFAULT_FILTERS } from "../bot/lib/defaults.ts";

const profile = {
  candidate: { ...CANDIDATE },
  filters: structuredClone(DEFAULT_FILTERS),
  updatedAt: new Date().toISOString(),
};

const cases: [string, boolean, boolean][] = [
  ["Remote", true, true],
  ["Davenport, FL", false, true],
  ["Orlando, Florida", false, true],
  ["Kissimmee", false, true],
  ["St. Cloud, FL", false, true],
  ["St. Cloud", false, true],
  ["jobs in Kissimmee", false, true],
  ["Work or contract in Orlando", false, true],
  ["ok to relocate to Lakeland", false, true],
  ["United States", false, false],
  ["Davenport, Iowa", false, false],
  ["Davenport, IA", false, false],
  ["Sanford, North Carolina", false, false],
  ["Sanford, NC", false, false],
  ["Orlando, CA", false, false],
  ["Miami, FL", false, false],
  ["OK", false, false],
];

if (normalizeLocation("St. Cloud, FL") !== "st cloud, fl") {
  throw new Error("normalizeLocation(St. Cloud) failed");
}

let failed = 0;
for (const [loc, remote, expect] of cases) {
  const got = matchesGeo(loc, remote, profile);
  if (got !== expect) {
    failed++;
    console.error("FAIL", JSON.stringify(loc), { remote, got, expect });
  }
}
if (failed) {
  console.error(`geo-smoke: ${failed}/${cases.length} failed`);
  process.exit(1);
}
console.log(`geo-smoke: ${cases.length}/${cases.length} ok`);
