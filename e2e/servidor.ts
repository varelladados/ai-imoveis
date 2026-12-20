// Monta o app (`next build`) e sobe um `next start` só para os testes de ponta a ponta; derruba no fim.
// É o mesmo modo que roda na Vercel. (O `next dev` com Turbopack, num navegador sem janela, entra num
// laço de "HMR hash mismatch" e recarrega a página sem parar; por isso não é usado aqui.)
// Prioridade baixa, sem janela, fonte do seed (nunca a privada) e interpretador por regras (sem IA).
// E2E_SEM_BUILD=1 pula o build quando ele já foi feito com este mesmo código.
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { constants, setPriority } from "node:os";
import { BASE, PORTA } from "./comum";

const NEXT = "node_modules/next/dist/bin/next";
export const AMBIENTE = {
  ...process.env,
  AI_FONTE_PRIVADA: "0", AI_PROVIDER: "regras", OFICINA_DICIONARIO: "1", LIMITE_CONVERSA_POR_MINUTO: "40",
  NEXT_TELEMETRY_DISABLED: "1", QV_NOME: "", QV_CRECI: "", QV_WHATSAPP: "",
};
let next: ChildProcess | undefined;

async function responde(): Promise<boolean> {
  try { const r = await fetch(BASE + "/manifest.webmanifest"); return r.ok; } catch { return false; }
}

function baixaPrioridade(c: ChildProcess) {
  try { setPriority(c.pid!, constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* sem permissão: segue */ }
}

function rodar(args: string[]): Promise<void> {
  return new Promise((ok, falha) => {
    const c = spawn(process.execPath, [NEXT, ...args], { env: AMBIENTE, stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
    baixaPrioridade(c);
    let erro = "";
    c.stderr!.on("data", (d) => { erro += d; });
    c.on("exit", (codigo) => (codigo === 0 ? ok() : falha(new Error(`next ${args[0]} saiu com ${codigo}\n${erro.slice(-2000)}`))));
  });
}

export async function setup() {
  if (await responde()) throw new Error(`A porta ${PORTA} já está em uso: feche o que estiver lá antes de rodar os testes.`);
  // o AGENTS.md antes de o next rodar: o teste confere no fim que nada foi acrescentado
  process.env.E2E_AGENTS_MD5 = createHash("md5").update(readFileSync("AGENTS.md")).digest("hex");
  if (process.env.E2E_SEM_BUILD !== "1") await rodar(["build"]);
  next = spawn(process.execPath, [NEXT, "start", "-p", String(PORTA)], { env: AMBIENTE, stdio: "ignore", windowsHide: true });
  baixaPrioridade(next);
  for (let t = 0; t < 60; t++) {
    if (await responde()) return;
    await new Promise((r) => setTimeout(r, 1000));
  }
  await teardown();
  throw new Error("O next start não respondeu em 1 minuto.");
}

export async function teardown() {
  if (!next?.pid) return;
  if (process.platform === "win32") { try { execFileSync("taskkill", ["/PID", String(next.pid), "/T", "/F"], { stdio: "ignore" }); } catch { /* já saiu */ } }
  else next.kill("SIGTERM");
  next = undefined;
}
