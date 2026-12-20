// As rotas api/conversa e api/buscar: o que entra pela internet. O motor e a aderência já têm
// teste próprio (conversas.test.ts, nucleo.test.ts); aqui se confere o que cada rota aceita, o que
// recusa e que a resposta é a mesma que o núcleo dá.
import { beforeAll, describe, expect, it } from "vitest";
import type { Imovel } from "../nucleo/tipos";
import { estadoInicial, perfilVazio } from "../nucleo/tipos";
import { conversar } from "../nucleo/fluxo/motor";
import { fonteSeed } from "../nucleo/fontes";
import { interpretadorRegras } from "../nucleo/interpretador/regras";
import seed from "../dados/seed/imoveis.json";

const base = seed as unknown as Imovel[];
type Rota = (req: Request) => Promise<Response>;
let conversa: Rota, buscar: Rota;
const pedir = (rota: Rota, corpo: unknown, cru = false, ip = "203.0.113.1") =>
  rota(new Request("http://teste.local/api", {
    method: "POST", headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: cru ? (corpo as string) : JSON.stringify(corpo),
  }));
const json = (x: unknown) => JSON.parse(JSON.stringify(x));

beforeAll(async () => {
  delete process.env.AI_FONTE_PRIVADA;   // só os imóveis fictícios, como no site público
  delete process.env.AI_PROVIDER;        // interpretador por regras, sem chave
  ({ POST: conversa } = await import("../app/api/conversa/route"));
  ({ POST: buscar } = await import("../app/api/buscar/route"));
});

describe("rota conversa", () => {
  it("a primeira mensagem dá a mesma resposta que o motor", async () => {
    const msg = "quero um apê pra alugar na asa sul";
    const r = await pedir(conversa, { mensagem: msg }); const d = await r.json();
    expect(r.status).toBe(200);
    const esperado = await conversar({ mensagem: msg, perfil: perfilVazio(), estado: estadoInicial(), memorias: [] }, { fonte: fonteSeed(), interpretador: interpretadorRegras });
    expect(d).toEqual(json(esperado));
    expect(d.estado.no).toBe("ORCAMENTO");
  });
  it("o estado que volta da tela continua a conversa", async () => {
    const d1 = await (await pedir(conversa, { mensagem: "quero um apê pra alugar na asa sul" })).json();
    const d2 = await (await pedir(conversa, { mensagem: "até 5 mil, 2 quartos", perfil: d1.perfil, estado: d1.estado })).json();
    expect(d2.estado.no).toBe("PREVIA");
    expect(d2.perfil).toMatchObject({ intencao: "alugar", orcamento: { max: 5000 }, porte: { quartos_min: 2 } });
  });
  it("todo imóvel mostrado existe na base fictícia", async () => {
    const d = await (await pedir(conversa, { mensagem: "apartamento de 2 quartos para alugar em Águas Claras até 4.500" })).json();
    const ids = new Set(base.map((x) => x.id));
    const mostrados = d.blocos.flatMap((b: any) => b.imoveis ?? []);
    expect(mostrados.length).toBeGreaterThan(0);
    for (const i of mostrados) expect(ids.has(i.id)).toBe(true);
  });
  it("recusa o que não é um pedido", async () => {
    for (const ruim of ["isto não é json", "null", "[]", '"texto solto"']) expect((await pedir(conversa, ruim, true)).status).toBe(400);
    expect((await pedir(conversa, { mensagem: "x".repeat(601) })).status).toBe(400);
    expect((await pedir(conversa, { mensagem: 42 })).status).toBe(400);
    expect((await pedir(conversa, { escolha: { fluxo: "apagar_tudo" } })).status).toBe(400);
    expect((await pedir(conversa, { escolha: { ops: Array(13).fill({ op: "x" }) } })).status).toBe(400);
    expect(await (await pedir(conversa, { mensagem: 42 })).json()).toEqual({ erro: "pedido inválido" });
  });
  it("mensagem no limite de 600 caracteres passa", async () => {
    expect((await pedir(conversa, { mensagem: "apartamento ".repeat(60).slice(0, 600) })).status).toBe(200);
  });
});

describe("rota buscar", () => {
  const perfil = { ...perfilVazio(), intencao: "alugar" as const, tipo: ["apartamento" as const] };
  it("perfil dá contagem, itens ordenados e filtros dinâmicos", async () => {
    const r = await pedir(buscar, { perfil }); const d = await r.json();
    expect(r.status).toBe(200);
    expect(d.contagem).toBe(d.itens.length);
    expect(d.contagem).toBeGreaterThan(0);
    expect(d.contagem).toBeLessThan(base.length);
    for (let k = 1; k < d.itens.length; k++) expect(d.itens[k - 1].aderencia).toBeGreaterThanOrEqual(d.itens[k].aderencia);
    expect(d.filtros.length).toBeGreaterThan(0);
  });
  it("sem perfil devolve a base inteira", async () => {
    expect((await (await pedir(buscar, {})).json()).contagem).toBe(base.length);
  });
  it("ids (favoritos) devolvem os resumos e dizem quais não existem mais", async () => {
    const ids = [base[0].id, base[1].id, "nao-existe"];
    const d = await (await pedir(buscar, { ids })).json();
    expect(d.itens.map((x: any) => x.id).sort()).toEqual([base[0].id, base[1].id].sort());
    expect(d.ausentes).toEqual(["nao-existe"]);
    expect(Object.keys(d.itens[0]).sort()).toEqual(["aderencia", "etiquetas", "id", "linha", "preco", "tipo", "titulo", "valor"]);
  });
  it("recusa o que não é um pedido", async () => {
    for (const ruim of ["isto não é json", "null", '"x"']) expect((await pedir(buscar, ruim, true)).status).toBe(400);
    expect((await pedir(buscar, { ids: Array(201).fill("a") })).status).toBe(400);
    expect((await pedir(buscar, { ids: "a" })).status).toBe(400);
    expect((await pedir(buscar, { perfil: { intencao: "trocar" } })).status).toBe(400);
  });
});
