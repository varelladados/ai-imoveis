// Comparar imóveis lado a lado (nucleo/comparar.ts).
import { describe, expect, it } from "vitest";
import { comparar, idsParaComparar, MAX_COMPARAR } from "../nucleo/comparar";
import type { Imovel } from "../nucleo/tipos";
import seed from "../dados/seed/imoveis.json";

const base = seed as unknown as Imovel[];
const um = (over: Partial<Imovel>): Imovel => ({ ...base.find((i) => i.intencao === "alugar")!, atributos: {}, ...over });

describe("códigos que vêm no endereço", () => {
  it("tira repetidos, ignora o que não é código e para no máximo", () => {
    expect(idsParaComparar("F0001, F0002,F0001,,<script>,F0003,F0004,F0005")).toEqual(["F0001", "F0002", "F0003", "F0004"]);
    expect(MAX_COMPARAR).toBe(4);
    expect(idsParaComparar(undefined)).toEqual([]);
    expect(idsParaComparar(["F0001", "F0002"])).toEqual(["F0001", "F0002"]);
  });
});

describe("comparação", () => {
  it("uma coluna por imóvel e as linhas básicas", () => {
    const c = comparar(base.filter((i) => i.intencao === "alugar").slice(0, 3));
    expect(c.cabecalho).toHaveLength(3);
    for (const l of c.linhas) expect(l.valores).toHaveLength(3);
    const rotulos = c.linhas.map((l) => l.rotulo);
    for (const r of ["Preço", "Condomínio", "IPTU", "Total por mês", "Preço por m²", "Área", "Quartos", "Vagas"]) expect(rotulos).toContain(r);
    expect(c.avisos).toEqual([]);
  });

  it("destaca o menor preço e o menor total, e não destaca empate geral", () => {
    const c = comparar([
      um({ id: "A", preco: 3000, condominio: 500, iptu: 100, area: 60 }),
      um({ id: "B", preco: 2500, condominio: 900, iptu: 100, area: 45 }),
      um({ id: "C", preco: 2500, condominio: 400, iptu: 100, area: 40 }),
    ]);
    const l = (r: string) => c.linhas.find((x) => x.rotulo === r)!;
    expect(l("Preço").menor).toEqual([1, 2]);
    expect(l("Total por mês").menor).toEqual([2]);
    expect(l("Preço por m²").menor).toEqual([0]);
    expect(l("IPTU").menor).toBeUndefined();
  });

  it("aluguel com venda: avisa e não destaca preço nenhum", () => {
    const c = comparar([base.find((i) => i.intencao === "alugar")!, base.find((i) => i.intencao === "comprar")!]);
    expect(c.avisos[0]).toMatch(/mistura aluguel e venda/);
    expect(c.linhas.every((l) => l.menor === undefined)).toBe(true);
  });

  it("atributo que só um informa aparece para todos, com 'não informa' nos outros", () => {
    const c = comparar([um({ id: "A", atributos: { piscina: true, andar: 0 } }), um({ id: "B", atributos: { piscina: false } })]);
    expect(c.linhas.find((l) => l.rotulo === "Piscina")!.valores).toEqual(["sim", "não"]);
    expect(c.linhas.find((l) => l.rotulo === "Andar")!.valores).toEqual(["térreo", "não informa"]);
  });

  it("nunca traz endereço de contato, anunciante nem telefone nas linhas", () => {
    const lista = base.slice(0, 4);
    const texto = JSON.stringify(comparar(lista).linhas);
    for (const i of lista) {
      expect(texto).not.toContain(i.anunciante);
      expect(texto).not.toContain(i.whatsapp);
    }
  });
});
