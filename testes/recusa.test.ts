// "não quero Taguatinga, quero Guará" buscava nos dois bairros (achado em 2026-12-27, no site no ar).
import { describe, expect, it } from "vitest";
import { filtrar } from "../nucleo/aderencia";
import { mesmaBusca } from "../nucleo/buscas";
import { conversar } from "../nucleo/fluxo/motor";
import { detalheDaBusca } from "../nucleo/historico";
import { interpretadorRegras, interpretarPorRegras } from "../nucleo/interpretador/regras";
import { aplicarOps } from "../nucleo/perfil/ops";
import { estadoInicial, perfilSchema, perfilVazio, type Imovel, type PerfilDeBusca } from "../nucleo/tipos";
import seed from "../dados/seed/imoveis.json";

const base = seed as unknown as Imovel[];
const fonte = { nome: "teste", todos: async () => base, buscar: async (p: PerfilDeBusca) => filtrar(base, p), porId: async () => null } as any;
const ler = (texto: string, perfil = perfilVazio()) => aplicarOps(perfil, interpretarPorRegras(texto, { perfil, memorias: [], aguardando: [] }).ops);
const onde = (texto: string, perfil?: PerfilDeBusca) => {
  const { regioes, bairros, quadras, fora } = ler(texto, perfil).localizacao;
  return { quer: [...regioes, ...bairros, ...quadras].sort(), fora: [...fora].sort() };
};

describe("lugar recusado", () => {
  it.each<[string, string[], string[]]>([
    ["não quero Taguatinga, quero Guará", ["Guará"], ["Taguatinga"]],
    ["Guará, mas não Taguatinga", ["Guará"], ["Taguatinga"]],
    ["qualquer lugar menos Taguatinga", [], ["Taguatinga"]],
    ["em qualquer bairro menos no Guará", [], ["Guará"]],
    ["Asa Norte ou Asa Sul, exceto Sudoeste", ["Asa Norte", "Asa Sul"], ["Sudoeste"]],
    ["sem ser no Guará", [], ["Guará"]],
    ["desde que não seja em Taguatinga", [], ["Taguatinga"]],
    ["não quero morar em Taguatinga nem no Guará", [], ["Guará", "Taguatinga"]],
    ["não quero Taguatinga, Sobradinho e Guará", [], ["Guará", "Sobradinho", "Taguatinga"]],
    ["não quero Taguatinga, Guará ou Asa Norte", ["Asa Norte", "Guará"], ["Taguatinga"]],
    ["Taguatinga não, Guará", ["Guará"], ["Taguatinga"]],
    ["quero no Guará não quero Taguatinga", ["Guará"], ["Taguatinga"]],
    ["no Plano Piloto, menos a Asa Norte", ["Plano Piloto"], ["Asa Norte"]],
    ["Asa Norte, menos a 210 norte", ["Asa Norte"], ["SQN 210"]],
    ["não quero a SQN 210, quero a SQN 312", ["SQN 312"], ["SQN 210"]],
    ["longe de Taguatinga", [], ["Taguatinga"]],
  ])("%s", (texto, quer, fora) => expect(onde(texto)).toEqual({ quer, fora }));

  it.each<[string, string[]]>([
    ["2 quartos por 3 mil ou menos no Guará", ["Guará"]],
    ["quero pagar menos no Guará", ["Guará"]],
    ["pelo menos 2 quartos no Guará", ["Guará"]],
    ["não quero ficar longe de Taguatinga", ["Taguatinga"]],
    ["não quero só Taguatinga, Guará também", ["Guará", "Taguatinga"]],
    ["se não no Guará, na Asa Sul", ["Asa Sul", "Guará"]],
    ["por que não no Guará?", ["Guará"]],
    ["apartamento sem garagem no Guará", ["Guará"]],
    ["não quero sair de Taguatinga", ["Taguatinga"]],
  ])("não é recusa: %s", (texto, quer) => expect(onde(texto)).toEqual({ quer, fora: [] }));

  it("a recusa não muda o peso do que vem junto", () => {
    expect(ler("qualquer lugar menos Taguatinga, com varanda").atributos).toEqual([{ chave: "varanda", valor: true, peso: "obrigatorio" }]);
    expect(ler("qualquer lugar menos Taguatinga com varanda").atributos[0].peso).toBe("obrigatorio");
    expect(ler("não quero Taguatinga nem piscina").atributos).toEqual([{ chave: "piscina", valor: true, peso: "excluir" }]);
    expect(ler("comprar casa, não quero Taguatinga, 3 quartos até 800 mil")).toMatchObject({ intencao: "comprar", tipo: ["casa"], porte: { quartos_min: 3 }, orcamento: { max: 800_000 } });
  });

  it("vale o que foi dito por último", () => {
    const quis = ler("casa em Taguatinga ou Guará");
    const recusou = ler("não quero Taguatinga", quis);
    expect(recusou.localizacao).toMatchObject({ bairros: ["Guará"], fora: ["Taguatinga"] });
    expect(ler("pode ser em Taguatinga", recusou).localizacao).toMatchObject({ bairros: ["Guará", "Taguatinga"], fora: [] });
    expect(ler("tanto faz onde", recusou).localizacao).toMatchObject({ qualquer: true, bairros: [], fora: ["Taguatinga"] });
  });

  it("o filtro tira o lugar recusado, e só ele", () => {
    const sem = (t: string) => filtrar(base, ler(t));
    const taguatinga = base.filter((i) => i.bairro === "Taguatinga").length;
    expect(taguatinga).toBeGreaterThan(0);
    expect(sem("qualquer lugar menos Taguatinga")).toHaveLength(base.length - taguatinga);
    const guara = sem("qualquer lugar menos Guará");
    expect(guara.some((i) => i.bairro === "Guará")).toBe(false);
    expect(guara.some((i) => i.bairro === "Park Sul")).toBe(true); // outro bairro da mesma região
    const plano = sem("no Plano Piloto, menos a Asa Norte");
    expect(plano.length).toBeGreaterThan(0);
    expect(plano.every((i) => i.regiao === "Plano Piloto" && i.bairro !== "Asa Norte")).toBe(true);
    expect(sem("qualquer lugar menos o Plano Piloto").some((i) => i.regiao === "Plano Piloto")).toBe(false);
  });

  it("a conversa diz o que anotou, não oferece o bairro recusado e mostra no resumo", async () => {
    const r = await conversar({ mensagem: "não quero Taguatinga, alugar apartamento", perfil: perfilVazio(), estado: estadoInicial(), memorias: [] } as any, { fonte, interpretador: interpretadorRegras });
    expect(r.blocos[0].texto).toContain("sem Taguatinga");
    expect(r.blocos.flatMap((b) => b.chips ?? []).some((c) => c.rotulo === "Taguatinga")).toBe(false);
    expect(detalheDaBusca(ler("qualquer lugar menos Taguatinga e Guará"))).toBe("qualquer região, menos Taguatinga e Guará");
  });

  it("ficha guardada antes, sem o campo, continua valendo", () => {
    const nova = ler("casa no Guará"), velha = structuredClone(nova) as any;
    delete velha.localizacao.fora;
    expect(perfilSchema.parse(velha).localizacao.fora).toEqual([]);
    expect(filtrar(base, velha)).toEqual(filtrar(base, nova));
    expect(mesmaBusca(velha, nova)).toBe(true);
    expect(mesmaBusca(ler("não quero Taguatinga", velha), nova)).toBe(false);
    expect(detalheDaBusca(velha)).toBe("Guará");
  });
});
