#!/usr/bin/env node
/**
 * Ensure Cursor login for local Agent SDK.
 * Exit 0 when already signed in or login succeeds.
 * Exit 1 with Portuguese guidance on failure / hang alternatives.
 */
import { spawn } from "node:child_process";

const SDK = ["--yes", "@grok/agent-sdk@0.7.7"];

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      stdio: opts.capture ? ["ignore", "pipe", "pipe"] : "inherit",
      shell: process.platform === "win32",
      env: process.env,
    });
    let out = "";
    let err = "";
    if (opts.capture) {
      child.stdout?.on("data", (b) => {
        out += b.toString();
      });
      child.stderr?.on("data", (b) => {
        err += b.toString();
        // Always show login progress / browser URL
        process.stderr.write(b);
      });
    }
    child.on("error", (e) => resolve({ code: 1, out, err: String(e) }));
    child.on("close", (code) => resolve({ code: code ?? 1, out, err }));
  });
}

function alreadySignedIn(whoamiJson, code) {
  if (code !== 0) return false;
  try {
    const data = JSON.parse(whoamiJson);
    if (data?.error) return false;
    return Boolean(
      data?.email || data?.authId || data?.credentialSource || data?.teamName,
    );
  } catch {
    return false;
  }
}

async function main() {
  console.log("");
  console.log("============================================================");
  console.log("  LOGIN CURSOR (necessario para o modelo responder no chat)");
  console.log("============================================================");
  console.log("");

  const who = await run("npx", [...SDK, "whoami", "--json"], { capture: true });
  if (alreadySignedIn(who.out, who.code)) {
    console.log("OK: voce ja esta logado no Cursor neste computador.");
    return 0;
  }

  console.log("Voce ainda NAO esta logado.");
  console.log("");
  console.log("Vou abrir o navegador para entrar na conta Cursor.");
  console.log("Se o navegador NAO abrir, copie a URL impressa abaixo");
  console.log("e cole manualmente no Chrome ou Edge.");
  console.log("");
  console.log("Se ficar travado mais de 2 minutos:");
  console.log("  1) Pressione Ctrl+C");
  console.log("  2) Abra https://cursor.com/dashboard -> Integrations / API Keys");
  console.log("  3) Crie uma API key (NAO compartilhe com ninguem)");
  console.log("  4) Rode login.bat  OU:");
  console.log(
    '     npx --yes "@grok/agent-sdk@0.7.7" login --api-key SUA_CHAVE',
  );
  console.log("");

  const login = await run("npx", [...SDK, "login"], { capture: true });
  if (login.code !== 0) {
    console.error("");
    console.error("ERRO: login falhou, expirou ou foi cancelado.");
    console.error("Alternativa SEM depender do navegador abrir sozinho:");
    console.error(
      '  npx --yes "@grok/agent-sdk@0.7.7" login --api-key SUA_CHAVE',
    );
    console.error(
      "Crie a chave em: https://cursor.com/dashboard (Integrations / API Keys)",
    );
    console.error("Depois rode start.bat de novo.");
    console.error("");
    return 1;
  }

  const who2 = await run("npx", [...SDK, "whoami", "--json"], { capture: true });
  if (alreadySignedIn(who2.out, who2.code)) {
    console.log("");
    console.log("OK: login concluido.");
    return 0;
  }

  console.error("");
  console.error(
    "ERRO: login rodou, mas whoami ainda nao confirma a sessao.",
  );
  console.error(
    "Feche o Prompt, abra de novo, ou use login --api-key (ver acima).",
  );
  return 1;
}

process.exit(await main());
