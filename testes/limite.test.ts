// Limite de pedidos por IP em /api/conversa (app/lib/limite.ts).
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { criarLimitador, ipDe, limiteDaConversa } from "../app/lib/limite";

describe("limitador", () => {
  it("deixa passar até o máximo e barra o seguinte, dizendo quanto esperar", () => {
    const l = criarLimitador(3, 60_000);
    for (let k = 0; k < 3; k++) expect(l.permitir("a", 1000).ok).toBe(true);
    expect(l.permitir("a", 1000)).toEqual({ ok: false, esperarS: 60 });
    expect(l.permitir("a", 31_000)).toEqual({ ok: false, esperarS: 30 });
  });
  it("cada IP conta por si", () => {
    const l = criarLimitador(1, 60_000);
    expect(l.permitir("a", 0).ok).toBe(true);
    expect(l.permitir("b", 0).ok).toBe(true);
    expect(l.permitir("a", 0).ok).toBe(false);
  });
  it("a janela vence e a conta zera", () => {
    const l = criarLimitador(1, 60_000);
    expect(l.permitir("a", 0).ok).toBe(true);
    expect(l.permitir("a", 59_999).ok).toBe(false);
    expect(l.permitir("a", 60_000).ok).toBe(true);
  });
  it("a memória não cresce além do teto de IPs", () => {
    const l = criarLimitador(1, 60_000, 2);
    l.permitir("a", 0); l.permitir("b", 0); l.permitir("c", 0);   // "a" sai para "c" entrar
    expect(l.permitir("b", 0).ok).toBe(false);
    expect(l.permitir("a", 0).ok).toBe(true);
  });
  it("o IP vem do primeiro x-forwarded-for, ou do x-real-ip", () => {
    const r = (h: Record<string, string>) => new Request("http://x", { headers: h });
    expect(ipDe(r({ "x-forwarded-for": "198.51.100.7, 10.0.0.1" }))).toBe("198.51.100.7");
    expect(ipDe(r({ "x-real-ip": "198.51.100.8" }))).toBe("198.51.100.8");
    expect(ipDe(r({}))).toBe("desconhecido");
  });
  it("o limite vem do ambiente: padrão 30, 0 desliga, valor ruim volta ao padrão", () => {
    const antes = process.env.LIMITE_CONVERSA_POR_MINUTO;
    for (const [v, esperado] of [[undefined, 30], ["", 30], ["10", 10], ["0", 0], ["-1", 30], ["abc", 30]] as const) {
      if (v === undefined) delete process.env.LIMITE_CONVERSA_POR_MINUTO; else process.env.LIMITE_CONVERSA_POR_MINUTO = v;
      expect(limiteDaConversa()).toBe(esperado);
    }
    if (antes === undefined) delete process.env.LIMITE_CONVERSA_POR_MINUTO; else process.env.LIMITE_CONVERSA_POR_MINUTO = antes;
  });
});

describe("rota conversa com limite", () => {
  let POST: (req: Request) => Promise<Response>;
  const pedir = (ip: string) => POST(new Request("http://teste.local/api/conversa", {
    method: "POST", headers: { "Content-Type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify({ mensagem: "oi" }),
  }));
  beforeAll(async () => {
    delete process.env.AI_FONTE_PRIVADA; delete process.env.AI_PROVIDER;
    process.env.LIMITE_CONVERSA_POR_MINUTO = "3";
    vi.resetModules();
    ({ POST } = await import("../app/api/conversa/route"));
  });
  afterAll(() => { delete process.env.LIMITE_CONVERSA_POR_MINUTO; });
  it("o quarto pedido do mesmo IP no mesmo minuto recebe 429 com Retry-After; outro IP segue", async () => {
    for (let k = 0; k < 3; k++) expect((await pedir("192.0.2.1")).status).toBe(200);
    const barrado = await pedir("192.0.2.1");
    expect(barrado.status).toBe(429);
    expect(Number(barrado.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(await barrado.json()).toMatchObject({ erro: "muitos pedidos" });
    expect((await pedir("192.0.2.2")).status).toBe(200);
  });
});
