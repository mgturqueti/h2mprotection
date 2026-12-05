import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function projectRoot(): string {
  // bot/lib -> repo root (ai-career-agent/)
  return join(dirname(fileURLToPath(import.meta.url)), "../..");
}

export function envFilePath(): string {
  return join(projectRoot(), ".env");
}

function parseEnvFile(raw: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    map.set(key, value);
  }
  return map;
}

function serializeEnv(map: Map<string, string>): string {
  const lines = [
    "# Gerado localmente pelo portal / setup-telegram — NUNCA commitar",
    "# (ja esta no .gitignore)",
    "",
  ];
  for (const [key, value] of map) {
    const safe = /[\s#"']/.test(value) ? JSON.stringify(value) : value;
    lines.push(`${key}=${safe}`);
  }
  lines.push("");
  return lines.join("\n");
}

export async function readLocalEnv(): Promise<Map<string, string>> {
  try {
    const raw = await readFile(envFilePath(), "utf8");
    return parseEnvFile(raw);
  } catch {
    return new Map();
  }
}

export function maskSecret(value: string | undefined): {
  configured: boolean;
  hint: string;
} {
  const v = value?.trim() ?? "";
  if (!v) return { configured: false, hint: "(nao configurado)" };
  if (v.length <= 8) return { configured: true, hint: "********" };
  return { configured: true, hint: `…${v.slice(-4)}` };
}

export async function telegramEnvStatus(): Promise<{
  botToken: { configured: boolean; hint: string };
  webhookSecret: { configured: boolean; hint: string };
  envPath: string;
}> {
  const map = await readLocalEnv();
  const fromFileToken = map.get("TELEGRAM_BOT_TOKEN");
  const fromFileSecret = map.get("TELEGRAM_WEBHOOK_SECRET");
  return {
    botToken: maskSecret(process.env.TELEGRAM_BOT_TOKEN || fromFileToken),
    webhookSecret: maskSecret(
      process.env.TELEGRAM_WEBHOOK_SECRET || fromFileSecret,
    ),
    envPath: envFilePath(),
  };
}

/**
 * Merge Telegram secrets into `.env` and process.env (local only).
 * Never logs secret values.
 */
export async function writeTelegramEnv(args: {
  botToken?: string;
  webhookSecret?: string;
}): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  if (process.env.AGENT_SERVE_GENERATION !== undefined) {
    return {
      ok: false,
      error:
        "Portal local nao grava .env em hosting Cursor. Use Secrets no Deployed Agents.",
    };
  }

  const token = args.botToken?.trim();
  const secret = args.webhookSecret?.trim();
  if (!token && !secret) {
    return { ok: false, error: "Informe token e/ou secret." };
  }
  if (secret && !/^[A-Za-z0-9_-]{1,256}$/.test(secret)) {
    return {
      ok: false,
      error:
        "TELEGRAM_WEBHOOK_SECRET invalido: use 1–256 chars A-Z a-z 0-9 _ - (regra do Telegram secret_token).",
    };
  }

  const map = await readLocalEnv();
  if (token) {
    map.set("TELEGRAM_BOT_TOKEN", token);
    process.env.TELEGRAM_BOT_TOKEN = token;
  }
  if (secret) {
    map.set("TELEGRAM_WEBHOOK_SECRET", secret);
    process.env.TELEGRAM_WEBHOOK_SECRET = secret;
  }

  // Keep unrelated keys if present
  await writeFile(envFilePath(), serializeEnv(map), "utf8");
  return { ok: true, path: envFilePath() };
}
