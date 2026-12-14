// A rota do "Quanto vale": o que entra pela internet. O núcleo (testes/opiniao.test.ts) decide a
// faixa; aqui se confere o que a rota aceita, o que recusa e o que ela nunca devolve.
import { beforeAll, describe, expect, it } from "vitest";
import type { Imovel } from "../nucleo/tipos";
import { lerDescricao, opinar } from "../nucleo/opiniao";
import seed from "../dados/seed/imoveis.json";

const base = seed as unknown as Imovel[];
const TEXTO = "apartamento de 2 quartos com 70 m2 em Águas Claras";
let GET: () => Promise<Response>, POST: (req: Request) => Promise<Response>;
const pedir = (corpo: unknown, cru = false) =>
  POST(new Request("http://teste.local/api/quanto-vale", { method: "POST", headers: { "Content-Type": "application/json" }, body: cru ? (corpo as string) : JSON.stringify(corpo) }));

beforeAll(async () => {
  delete process.env.AI_FONTE_PRIVADA;   // só os imóveis fictícios, como no site público
  ({ GET, POST } = await import("../app/api/quanto-vale/route"));
});

describe("rota quanto-vale: GET", () => {
  it("devolve os bairros com imóvel à venda e avisa que o dado é fictício", async () => {
    const r = await GET(); const d = await r.json();
    expect(r.status).toBe(200);
    expect(d.ficticio).toBe(true);
    expect(d.bairros.length).toBeGreaterThan(3);
    expect(d.bairros).toContain("Águas Claras");
    expect(Object.keys(d).sort()).toEqual(["bairros", "ficticio"]);
  });
});

describe("rota quanto-vale: POST", () => {
  it("o texto do proprietário dá a mesma opinião que o núcleo", async () => {
    const r = await pedir({ texto: TEXTO }); const d = await r.json();
    expect(r.status).toBe(200);
    expect(d.opiniao).toEqual(JSON.parse(JSON.stringify(opinar(base, lerDescricao(TEXTO)))));
    expect(d.opiniao.ok).toBe(true);
    expect(d.opiniao.min).toBeLessThan(d.opiniao.max);
  });
  it("a resposta não fica guardada em cache", async () => {
    expect((await pedir({ texto: TEXTO })).headers.get("Cache-Control")).toBe("no-store");
  });
  it("o que a pessoa corrigiu na tela vale mais que o texto", async () => {
    const d = await (await pedir({ texto: TEXTO, ficha: { bairro: "Asa Norte", area: 95 } })).json();
    expect(d.opiniao.ficha).toMatchObject({ tipo: "apartamento", bairro: "Asa Norte", area: 95, quartos: 2 });
  });
  it("só a ficha, sem texto, também serve", async () => {
    const d = await (await pedir({ ficha: { tipo: "apartamento", bairro: "Águas Claras", area: 70, quartos: 2 } })).json();
    expect(d.opiniao).toEqual((await (await pedir({ texto: TEXTO })).json()).opiniao);
  });
  it("pedido vazio não é erro: a resposta diz o que falta", async () => {
    const r = await pedir({}); const d = await r.json();
    expect(r.status).toBe(200);
    expect(d.opiniao).toMatchObject({ ok: false, motivo: "falta_dado" });
    expect(d.opiniao.faltam).toEqual(expect.arrayContaining(["tipo", "bairro", "area"]));
  });
  it("valor absurdo na ficha é ignorado, não usado", async () => {
    const d = await (await pedir({ ficha: { tipo: "castelo", bairro: "Águas Claras", area: -5, quartos: 2 } })).json();
    expect(d.opiniao.ok).toBe(false);
    expect(d.opiniao.ficha).toMatchObject({ tipo: null, area: null });
  });
  it("recusa o que não é um pedido", async () => {
    for (const ruim of ["isto não é json", "null", "[]", '"texto solto"']) expect((await pedir(ruim, true)).status).toBe(400);
    expect((await pedir({ texto: "x".repeat(501) })).status).toBe(400);
    expect((await pedir({ texto: 42 })).status).toBe(400);
    expect((await pedir({ ficha: { area: "70" } })).status).toBe(400);
    expect((await pedir({ ficha: "apartamento" })).status).toBe(400);
    expect(await (await pedir({ texto: 42 })).json()).toEqual({ erro: "pedido inválido" });
  });
  it("texto no limite de 500 caracteres passa", async () => {
    expect((await pedir({ texto: (TEXTO + " ").repeat(20).slice(0, 500) })).status).toBe(200);
  });
  it("nunca devolve endereço, anunciante, telefone nem descrição de um imóvel", async () => {
    const pedidos = [{ texto: TEXTO }, { ficha: { tipo: "apartamento", bairro: "Asa Norte", area: 90, quartos: 3 } }, { ficha: { tipo: "casa", bairro: "Lago Sul", area: 300 } }, {}];
    const segredos = new Set<string>();
    for (const x of base) for (const v of [x.endereco, x.anunciante, x.whatsapp, x.descricao]) if (v && String(v).length > 5) segredos.add(String(v));
    let comFaixa = 0;
    for (const p of pedidos) {
      const d = await (await pedir(p)).json(); const txt = JSON.stringify(d);
      if (d.opiniao.ok) comFaixa++;
      for (const s of segredos) expect(txt.includes(s), `a resposta não pode conter "${s}"`).toBe(false);
      for (const campo of ["endereco", "anunciante", "whatsapp", "descricao", "quadra"]) expect(txt).not.toContain(`"${campo}"`);
    }
    expect(comFaixa).toBeGreaterThan(0);   // o teste só vale se alguma resposta trouxe comparáveis
  });
  it("cada comparável traz só tipo, bairro, área, quartos, preço e o código do imóvel", async () => {
    const d = await (await pedir({ texto: TEXTO })).json();
    expect(d.opiniao.comparaveis.length).toBeGreaterThan(0);
    for (const c of d.opiniao.comparaveis) expect(Object.keys(c).sort()).toEqual(["area", "bairro", "id", "m2", "preco", "quartos", "tipo"]);
  });
});
