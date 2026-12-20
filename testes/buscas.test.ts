// Buscas salvas: guardar, comparar com o retrato anterior e ler com segurança.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { guardado } from "../app/lib/guardado";
import { detalheDaSalva, lerBuscas, marcarVista, MAX_BUSCAS, mesmaBusca, novidades, resumoDasNovidades, salvarBusca, sumidos, type BuscaSalva } from "../nucleo/buscas";
import { perfilVazio, type ImovelResumo, type PerfilDeBusca } from "../nucleo/tipos";

const DIA1 = "2026-12-01T12:00:00.000Z", DIA2 = "2026-12-02T12:00:00.000Z";
const im = (id: string, valor: number): ImovelResumo => ({ id, valor, titulo: id, linha: "", preco: "", etiquetas: [], aderencia: 1, tipo: "apartamento" });
const ficha = (max = 4000): PerfilDeBusca => { const p = perfilVazio(); p.intencao = "alugar"; p.tipo = ["apartamento"]; p.localizacao.bairros = ["Asa Norte", "Sudoeste"]; p.orcamento.max = max; return p; };
const salva = (itens = [im("A", 1000), im("B", 2000), im("C", 3000)]): BuscaSalva => salvarBusca([], ficha(), itens, DIA1)![0];

describe("regra das buscas salvas", () => {
  it("separa novo, baixou, subiu, saiu do ar e não atende mais", () => {
    const b = salva([im("A", 1000), im("B", 2000), im("C", 3000), im("D", 10), im("E", 10)]);
    const agora = [im("A", 900), im("B", 2000), im("C", 3100), im("N", 50)];
    expect(sumidos(b, agora)).toEqual(["D", "E"]);
    const n = novidades(b, agora, ["D"]);
    expect(n.novos.map((i) => i.id)).toEqual(["N"]);
    expect(n.baixaram.map((x) => [x.imovel.id, x.era])).toEqual([["A", 1000]]);
    expect(n.subiram.map((x) => [x.imovel.id, x.era])).toEqual([["C", 3000]]);
    expect([n.sairam, n.fora]).toEqual([["D"], ["E"]]);
    expect(resumoDasNovidades(n)).toBe("1 novo · 1 baixou de preço · 1 subiu de preço · 1 saiu do ar · 1 não atende mais à busca");
  });

  it("sem mudança não há novidade, e 'já vi' zera a comparação", () => {
    const b = salva();
    expect(resumoDasNovidades(novidades(b, [im("C", 3000), im("A", 1000), im("B", 2000)], []))).toBe("");
    const agora = [im("A", 900), im("N", 50)];
    const [v] = marcarVista([b], b.em, agora, DIA2);
    expect(v.vista).toBe(DIA2);
    expect(v.em).toBe(DIA1);
    expect(resumoDasNovidades(novidades(v, agora, []))).toBe("");
  });

  it("código igual a nome de propriedade herdada conta como novo", () => {
    expect(novidades(salva(), [im("constructor", 1)], []).novos).toHaveLength(1);
  });

  it("a mesma busca não entra duas vezes, mesmo com a ordem dos bairros trocada", () => {
    const outra = ficha(); outra.localizacao.bairros.reverse(); outra.origem_dos_campos = { intencao: "chip" } as never;
    expect(mesmaBusca(ficha(), outra)).toBe(true);
    expect(mesmaBusca(ficha(), ficha(5000))).toBe(false);
    const l = [salva()];
    expect(salvarBusca(l, outra, [], DIA2)).toBe(l);
  });

  it("cheia, recusa em vez de tirar uma que a pessoa salvou", () => {
    let l: BuscaSalva[] = [];
    for (let k = 1; k <= MAX_BUSCAS; k++) l = salvarBusca(l, ficha(k * 1000), [], DIA1)!;
    expect(l).toHaveLength(MAX_BUSCAS);
    expect(salvarBusca(l, ficha(99000), [], DIA2)).toBeNull();
  });

  it("o detalhe mostra o que distingue buscas parecidas", () => {
    const p = ficha(); p.porte.vagas_min = 2;
    expect(detalheDaSalva(p)).toContain("2+ vagas");
  });

  it("o estragado fica de fora", () => {
    const b = salva();
    expect(lerBuscas("x")).toEqual([]);
    expect(lerBuscas([null, {}, { ...b, perfil: {} }, { ...b, vistos: [1] }, { ...b, vistos: { A: "1" } }, { ...b, vista: "ontem" }, b])).toEqual([b]);
  });
});

describe("no aparelho", () => {
  let dados: Map<string, string>, recusa: boolean;
  beforeEach(() => {
    dados = new Map(); recusa = false;
    vi.stubGlobal("localStorage", { getItem: (k: string) => dados.get(k) ?? null, removeItem: (k: string) => dados.delete(k), setItem: (k: string, v: string) => { if (recusa) throw new Error("QuotaExceededError"); dados.set(k, v); } });
  });

  it("salva, abre sem perder a ficha, apaga, e 'apagar tudo' leva junto", () => {
    expect(guardado.salvarBusca(ficha(), [im("A", 1000)])).toBe("salva");
    const [b] = guardado.buscas();
    expect(b.vistos).toEqual({ A: 1000 });
    guardado.abrirBusca(b);
    expect(guardado.perfil()).toEqual(ficha());
    expect(guardado.mudouNosFiltros()).toBe(true);
    expect(guardado.falas()).toHaveLength(1);
    expect(guardado.apagarBusca(b.em)).toEqual([]);
    guardado.salvarBusca(ficha(), []);
    guardado.apagarTudo();
    expect(dados.has("ai.buscas")).toBe(false);
  });

  it("sem espaço, diz que não guardou", () => {
    recusa = true;
    expect(guardado.salvarBusca(ficha(), [])).toBe("sem-espaco");
  });
});
