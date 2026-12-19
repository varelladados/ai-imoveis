// Simulação de financiamento (nucleo/financiamento.ts): a conta, sem taxa nenhuma embutida.
import { describe, expect, it } from "vitest";
import { jurosMensalDe, price, problemas, sac, simular } from "../nucleo/financiamento";

describe("conta", () => {
  it("converte a taxa efetiva anual na mensal equivalente", () => {
    expect(jurosMensalDe(12.682503013196972)).toBeCloseTo(0.01, 12);
    expect(jurosMensalDe(0)).toBe(0);
  });

  it("Price: 100 mil em 12 meses a 1% ao mês dá parcela fixa de R$ 8.884,88", () => {
    const r = price(100_000, 0.01, 12);
    expect(r.primeira).toBeCloseTo(8884.88, 2);
    expect(r.ultima).toBe(r.primeira);
    expect(r.totalJuros).toBeCloseTo(6618.55, 1);
  });

  it("SAC: 120 mil em 12 meses a 1% ao mês começa em 11.200, termina em 10.100, juros de 7.800", () => {
    const r = sac(120_000, 0.01, 12);
    expect(r.primeira).toBeCloseTo(11_200, 6);
    expect(r.ultima).toBeCloseTo(10_100, 6);
    expect(r.totalJuros).toBeCloseTo(7_800, 6);
    // conferência pelo caminho longo: soma das parcelas mês a mês
    let saldo = 120_000, soma = 0;
    for (let k = 0; k < 12; k++) { soma += 10_000 + saldo * 0.01; saldo -= 10_000; }
    expect(r.totalPago).toBeCloseTo(soma, 6);
  });

  it("juros zero: as duas tabelas dividem o valor em partes iguais", () => {
    expect(price(1200, 0, 12).primeira).toBe(100);
    expect(sac(1200, 0, 12).primeira).toBe(100);
  });

  it("simular junta tudo: financiado é valor menos entrada", () => {
    const s = simular({ valor: 500_000, entrada: 100_000, prazoMeses: 360, jurosAnual: 12.682503013196972 })!;
    expect(s.financiado).toBe(400_000);
    expect(s.jurosMensal).toBeCloseTo(0.01, 10);
    expect(s.sac.primeira).toBeGreaterThan(s.price.primeira); // SAC começa mais alto
    expect(s.sac.totalJuros).toBeLessThan(s.price.totalJuros); // e paga menos juros no total
  });
});

describe("o que recusa", () => {
  it("sem juros informados não simula: a taxa é sempre a da pessoa", () => {
    expect(simular({ valor: 500_000, entrada: 100_000, prazoMeses: 360, jurosAnual: NaN })).toBeNull();
    expect(problemas({ valor: 500_000, entrada: 100_000, prazoMeses: 360, jurosAnual: NaN })[0]).toMatch(/juros/);
  });
  it("entrada maior que o valor, prazo fora da faixa e valor vazio", () => {
    expect(problemas({ valor: 100, entrada: 100, prazoMeses: 12, jurosAnual: 10 })).toEqual(["A entrada precisa ser menor que o valor do imóvel."]);
    expect(problemas({ valor: 100, entrada: 0, prazoMeses: 421, jurosAnual: 10 })[0]).toMatch(/prazo/);
    expect(problemas({ valor: 100, entrada: 0, prazoMeses: 12.5, jurosAnual: 10 })[0]).toMatch(/prazo/);
    expect(problemas({ valor: 0, entrada: 0, prazoMeses: 12, jurosAnual: 10 })[0]).toMatch(/valor/);
  });
});
