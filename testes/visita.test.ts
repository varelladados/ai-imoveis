// Pedido de visita: a mensagem diz o que a pessoa marcou e nunca conta o orçamento.
import { describe, expect, it } from "vitest";
import { mensagemDeVisita, resumoParaVisita } from "../nucleo/visita";
import { perfilVazio, type PerfilDeBusca } from "../nucleo/tipos";

const perfil = (): PerfilDeBusca => {
  const p = perfilVazio();
  p.intencao = "alugar"; p.tipo = ["apartamento"]; p.orcamento.max = 4321; p.porte.quartos_min = 1; p.porte.vagas_min = 2;
  p.atributos = [{ chave: "varanda", valor: true, peso: "obrigatorio" }, { chave: "piscina", valor: true, peso: "desejavel" }] as PerfilDeBusca["atributos"];
  return p;
};
const ap = { intencao: "alugar", tipo: "apartamento" } as const;

describe("resumo da busca", () => {
  it("leva o essencial e deixa o orçamento de fora", () => {
    const r = resumoParaVisita(perfil(), ap);
    expect(r).toMatch(/^1 quarto ou mais, 2 vagas ou mais, \S/);
    expect(r).not.toMatch(/4\.?321|R\$|piscina/i);
  });
  it("busca de outro negócio ou outro tipo não entra", () => {
    expect(resumoParaVisita(perfil(), { ...ap, intencao: "comprar" })).toBe("");
    expect(resumoParaVisita(perfil(), { ...ap, tipo: "casa" })).toBe("");
    expect(resumoParaVisita(null, ap)).toBe("");
  });
});

describe("mensagem", () => {
  it("sem nada marcado, pergunta os horários", () => {
    expect(mensagemDeVisita("X1", [], [], "")).toBe("Olá! Vi no AÍ! Imóveis o anúncio X1 e queria marcar uma visita.\nQuais horários você tem?");
  });
  it("junta dias e períodos na ordem da tela", () => {
    expect(mensagemDeVisita("X1", ["no domingo", "no sábado"], ["à tarde"], "2 quartos")).toContain("\nPosso no sábado ou no domingo, à tarde.\nO que procuro: 2 quartos.");
    expect(mensagemDeVisita("X1", [], ["à noite"], "")).toContain("Posso à noite.");
  });
});
