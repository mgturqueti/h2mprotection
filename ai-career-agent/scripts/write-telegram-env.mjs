#!/usr/bin/env node
/**
 * Writes TELEGRAM_* into .env from env BOT_TOKEN / WH_SECRET / CHAT_ID
 * (set by setup-telegram.bat|sh). Never prints secret values.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = join(root, ".env");

const token = (process.env.BOT_TOKEN || "").trim();
const secret = (process.env.WH_SECRET || "").trim();
const chatId = (process.env.CHAT_ID || "").trim();

if (!token || !secret) {
  console.error("BOT_TOKEN e WH_SECRET sao obrigatorios.");
  process.exit(1);
}
if (!/^[A-Za-z0-9_-]{1,256}$/.test(secret)) {
  console.error(
    "WH_SECRET invalido: use apenas A-Z a-z 0-9 _ - (1 a 256 chars).",
  );
  process.exit(1);
}

function parseEnv(raw) {
  const map = new Map();
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i <= 0) continue;
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    map.set(t.slice(0, i).trim(), v);
  }
  return map;
}

const map = existsSync(envPath)
  ? parseEnv(readFileSync(envPath, "utf8"))
  : new Map();
map.set("TELEGRAM_BOT_TOKEN", token);
map.set("TELEGRAM_WEBHOOK_SECRET", secret);

const lines = [
  "# Local only — never commit (.gitignore)",
  "",
  ...[...map.entries()].map(([k, v]) => {
    const safe = /[\s#"']/.test(v) ? JSON.stringify(v) : v;
    return `${k}=${safe}`;
  }),
  "",
];
writeFileSync(envPath, lines.join("\n"), "utf8");
console.log("OK: gravado", envPath);
console.log("    token  …" + token.slice(-4));
console.log("    secret …" + secret.slice(-4));

if (chatId) {
  // Best-effort: persist chat id via tool call if deps installed
  const r = spawnSync(
    "npx",
    [
      "--yes",
      "@grok/agent-sdk@0.7.7",
      "tool",
      "call",
      "save_profile",
      "--dir",
      ".",
      "--input",
      JSON.stringify({ telegramChatId: chatId }),
      "--json",
    ],
    { cwd: root, encoding: "utf8", shell: true },
  );
  if (r.status === 0) {
    console.log("OK: chatId salvo no perfil do agente.");
  } else {
    console.log(
      "Aviso: .env ok, mas chatId nao gravado no perfil (rode start.bat e /start no bot, ou use o portal).",
    );
  }
}
