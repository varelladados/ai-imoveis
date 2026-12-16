import { describe, expect, it } from "vitest";
import type { Imovel } from "../nucleo/tipos";
import { bairrosComVenda, fichaValida, lerDescricao, MIN_COMPARAVEIS, opinar } from "../nucleo/opiniao";
import seed from "../dados/seed/imoveis.json";

const base = seed as unknown as Imovel[];
const fake = (id: string, area: number, preco: number, extra: Partial<Imovel> = {}): Imovel => ({
  id, fonte: "teste", intencao: "comprar", tipo: "apartamento", regiao: "Asa Norte", bairro: "Asa Norte", quadra: "SQN 100",
  endereco: "SQN 100 Bloco A", preco, condominio: 0, iptu: 0, quartos: 3, suites: 1, vagas: 1, area, atributos: {},
  descricao: "fictício", anunciante: "Fulano Teste", whatsapp: "5561999990000", ...extra,
});

describe("quanto vale: ler a descrição", () => {
  it("texto do proprietário vira tipo, bairro, área e quartos", () => {
    expect(lerDescricao("apartamento de 3 quartos com 90 m2 na Asa Norte")).toEqual({ tipo: "apartamento", bairro: "Asa Norte", area: 90, quartos: 3 });
  });
  it("o que não entende fica vazio, sem chute", () => {
    const f = lerDescricao("quero saber quanto vale o meu");
    expect(f.tipo).toBeNull(); expect(f.bairro).toBeNull(); expect(f.area).toBeNull();
  });
  it("a ficha que chega da tela só aceita valores de verdade", () => {
    expect(fichaValida({ tipo: "castelo" as any, bairro: "  ", area: -3, quartos: 40 })).toEqual({ tipo: null, bairro: null, area: null, quartos: null });
    expect(fichaValida({ tipo: "casa", bairro: "Lago Sul", area: 250.4, quartos: 4 })).toEqual({ tipo: "casa", bairro: "Lago Sul", area: 250, quartos: 4 });
  });
});

describe("quanto vale: não sei em vez de chutar", () => {
  it("sem tipo, bairro ou área, diz o que falta", () => {
    const o = opinar(base, { tipo: "apartamento", bairro: null, area: null, quartos: 3 });
    expect(o.ok).toBe(false);
    if (!o.ok) { expect(o.motivo).toBe("falta_dado"); expect(o.faltam).toEqual(["bairro", "area"]); }
  });
  it(`com menos de ${MIN_COMPARAVEIS} comparáveis, não dá faixa`, () => {
    const dois = [fake("a", 90, 900000), fake("b", 95, 950000)];
    const o = opinar(dois, { tipo: "apartamento", bairro: "Asa Norte", area: 90, quartos: 3 });
    expect(o.ok).toBe(false);
    if (!o.ok) { expect(o.motivo).toBe("poucos_comparaveis"); expect(o.achados).toBe(2); }
  });
  it("aluguel, outro tipo, outro bairro, área muito diferente ou quartos distantes não contam", () => {
    const itens = [
      fake("ok1", 90, 900000), fake("ok2", 85, 860000),
      fake("alug", 90, 4000, { intencao: "alugar" }), fake("casa", 90, 900000, { tipo: "casa" }),
      fake("sul", 90, 900000, { bairro: "Asa Sul" }), fake("grande", 200, 2000000), fake("1q", 90, 900000, { quartos: 1 }),
    ];
    const o = opinar(itens, { tipo: "apartamento", bairro: "Asa Norte", area: 90, quartos: 3 });
    expect(o.ok).toBe(false);
    if (!o.ok) expect(o.achados).toBe(2);
  });
  it("no seed inteiro, nenhuma faixa sai com menos de 3 comparáveis", () => {
    for (const bairro of bairrosComVenda(base))
      for (const tipo of ["apartamento", "casa", "kitnet", "cobertura", "lote", "sala_comercial"] as const)
        for (const area of [40, 70, 100, 150, 300]) {
          const o = opinar(base, { tipo, bairro, area, quartos: null });
          if (o.ok) expect(o.usados).toBeGreaterThanOrEqual(MIN_COMPARAVEIS);
        }
  });
});

describe("quanto vale: a faixa", () => {
  it("sai da mediana do preço por m² dos parecidos, com faixa larga o bastante", () => {
    const itens = [fake("a", 90, 900000), fake("b", 90, 900000), fake("c", 90, 900000), fake("d", 100, 1000000)];
    const o = opinar(itens, { tipo: "apartamento", bairro: "Asa Norte", area: 100, quartos: 3 });
    expect(o.ok).toBe(true);
    if (o.ok) {
      expect(o.m2Meio).toBe(10000);
      expect(o.meio).toBe(1000000);
      expect(o.min).toBeLessThanOrEqual(920000); expect(o.max).toBeGreaterThanOrEqual(1080000); // ±8% no mínimo
      expect(o.min).toBeLessThan(o.meio); expect(o.max).toBeGreaterThan(o.meio);
    }
  });
  it("os comparáveis mostrados não levam endereço, quadra, anunciante nem telefone", () => {
    const o = opinar(base, { tipo: "apartamento", bairro: "Águas Claras", area: 70, quartos: 2 });
    expect(o.ok).toBe(true);
    if (o.ok) {
      expect(o.comparaveis.length).toBeGreaterThanOrEqual(3);
      expect(o.comparaveis.length).toBeLessThanOrEqual(5);
      const texto = JSON.stringify(o);
      for (const k of ["id", "endereco", "quadra", "anunciante", "whatsapp", "descricao"]) expect(texto).not.toContain(`"${k}"`);
    }
  });
  it("é rápida: 1.000 opiniões sobre o seed em menos de 2 s", () => {
    const t = Date.now();
    for (let i = 0; i < 1000; i++) opinar(base, { tipo: "apartamento", bairro: "Asa Norte", area: 60 + (i % 80), quartos: 3 });
    expect(Date.now() - t).toBeLessThan(2000);
  });
});
