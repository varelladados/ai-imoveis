import { beforeEach, describe, expect, it, vi } from "vitest";
import { guardado } from "../app/lib/guardado";
import { detalheDaBusca, guardarConversa, lerHistorico, MAX_CONVERSAS, MAX_FALAS, tituloDaBusca, valeGuardar, type ConversaGuardada, type Fala } from "../nucleo/historico";
import { estadoInicial, perfilVazio, type PerfilDeBusca } from "../nucleo/tipos";

const ficha = (bairro = "Asa Norte"): PerfilDeBusca => {
  const p = perfilVazio();
  p.intencao = "alugar"; p.tipo = ["apartamento"]; p.localizacao.bairros = [bairro]; p.orcamento.max = 4000; p.porte.quartos_min = 2;
  return p;
};
const falas: Fala[] = [{ de: "app", bloco: { texto: "Oi!" } }, { de: "eu", texto: "apê na asa norte" }];
const conversa = (k: number, bairro?: string): ConversaGuardada => ({ em: new Date(Date.UTC(2026, 11, 1, 0, k)).toISOString(), perfil: ficha(bairro), estado: estadoInicial(), falas, mudouNosFiltros: false });

describe("regra do histórico", () => {
  it("dá nome à busca só com o que já foi respondido", () => {
    expect(tituloDaBusca(ficha())).toBe("Apartamento para alugar");
    expect(detalheDaBusca(ficha()).replace(/\s/g, " ")).toBe("Asa Norte · até R$ 4.000 · 2 quartos ou mais");
    expect(detalheDaBusca(perfilVazio())).toBe("");
    const so = perfilVazio(); so.intencao = "comprar";
    expect(tituloDaBusca(so)).toBe("Imóvel para comprar");
  });

  it("não guarda conversa vazia, nem a que a pessoa não começou", () => {
    expect(valeGuardar(ficha(), [falas[0]])).toBe(false);
    expect(valeGuardar(perfilVazio(), falas)).toBe(false);
    expect(guardarConversa([], { ...conversa(1), perfil: perfilVazio() })).toEqual([]);
  });

  it("a mais nova vem primeiro, com limite de conversas e de falas", () => {
    let l: ConversaGuardada[] = [];
    for (let k = 0; k < MAX_CONVERSAS + 3; k++) l = guardarConversa(l, { ...conversa(k), falas: Array.from({ length: MAX_FALAS + 10 }, () => falas[1]) });
    expect(l).toHaveLength(MAX_CONVERSAS);
    expect(l[0].em).toBe(conversa(MAX_CONVERSAS + 2).em);
    expect(l[0].falas).toHaveLength(MAX_FALAS);
  });

  it("ignora o que está estragado ou é de outra versão", () => {
    expect(lerHistorico("x")).toEqual([]);
    expect(lerHistorico([null, {}, { ...conversa(1), perfil: { versao: 0 } }, { ...conversa(2), em: "ontem" }, { ...conversa(3), estado: null }, conversa(4)])).toEqual([conversa(4)]);
  });
});

describe("no aparelho", () => {
  let dados: Map<string, string>, teto: number;
  beforeEach(() => {
    dados = new Map(); teto = Infinity;
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => dados.get(k) ?? null, removeItem: (k: string) => dados.delete(k),
      setItem: (k: string, v: string) => { if (k === "ai.historico" && v.length > teto) throw new Error("QuotaExceededError"); dados.set(k, v); },
    });
  });

  it("retomar troca a conversa de agora pela guardada, sem perder nenhuma nem o aviso dos filtros", () => {
    dados.set("ai.historico", JSON.stringify([{ ...conversa(1, "Guará"), mudouNosFiltros: true }, conversa(2, "Sudoeste")]));
    guardado.salvarConversa(ficha("Asa Norte"), estadoInicial(), falas);
    guardado.retomarConversa(conversa(1).em);
    expect(guardado.perfil()!.localizacao.bairros).toEqual(["Guará"]);
    expect(guardado.mudouNosFiltros()).toBe(true);
    expect(guardado.historico().map((c) => c.perfil.localizacao.bairros[0])).toEqual(["Asa Norte", "Sudoeste"]);
  });

  it("com o histórico cheio, retomar a mais antiga não a perde", () => {
    dados.set("ai.historico", JSON.stringify(Array.from({ length: MAX_CONVERSAS }, (_, k) => conversa(50 - k, `B${k}`))));
    guardado.salvarConversa(ficha("Agora"), estadoInicial(), falas);
    guardado.retomarConversa(conversa(50 - MAX_CONVERSAS + 1).em);
    expect(guardado.perfil()!.localizacao.bairros).toEqual([`B${MAX_CONVERSAS - 1}`]);
    expect(guardado.historico()).toHaveLength(MAX_CONVERSAS);
  });

  it("sem espaço, tira as mais antigas até caber", () => {
    dados.set("ai.historico", JSON.stringify([conversa(3), conversa(2), conversa(1)]));
    teto = JSON.stringify([conversa(1), conversa(2)]).length + 50;
    guardado.salvarConversa(ficha("Nova"), estadoInicial(), falas);
    guardado.arquivarConversa();
    expect(guardado.historico().map((c) => c.perfil.localizacao.bairros[0])).toEqual(["Nova", "Asa Norte"]);
  });

  it("apagar tudo leva também as buscas anteriores", () => {
    dados.set("ai.historico", JSON.stringify([conversa(1)]));
    guardado.apagarTudo();
    expect(dados.size).toBe(0);
  });
});
