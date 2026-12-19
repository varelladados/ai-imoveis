// Trilha do financiamento: regra com número só entra com fonte oficial.
import { describe, expect, it } from "vitest";
import { DADOS_DA_SIMULACAO, FONTES, MARCOS } from "../nucleo/trilha";

describe("trilha do financiamento", () => {
  it("tem os sete marcos, na ordem", () => {
    expect(MARCOS.map((m) => m.nome)).toEqual(["Simulação", "Crédito", "Imóvel", "Conformidade", "Contrato", "Registro", "Liberação"]);
    for (const m of MARCOS) { expect(m.fazer.length, m.nome).toBeGreaterThan(0); expect(m.regras.length, m.nome).toBeGreaterThan(0); }
  });
  it("toda regra aponta uma fonte, toda fonte é usada e é de órgão oficial em https", () => {
    const usadas = new Set(MARCOS.flatMap((m) => m.regras.map((r) => r.fonte)));
    expect([...usadas].sort()).toEqual(Object.keys(FONTES).sort());
    for (const f of Object.values(FONTES)) {
      const u = new URL(f.url);
      expect(u.protocol).toBe("https:");
      expect(u.hostname, f.url).toMatch(/\.gov\.br$/);
    }
  });
  it("fora das regras não há número: prazo, taxa ou limite sem fonte não passa", () => {
    const soltos = [...MARCOS.flatMap((m) => [m.resumo, ...m.fazer]), ...DADOS_DA_SIMULACAO.flatMap((g) => [g.grupo, ...g.itens])];
    expect(soltos.filter((t) => /[\d%]|R\$/.test(t))).toEqual([]);
  });
});
