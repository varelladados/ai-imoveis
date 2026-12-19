// Simulação de financiamento: só a conta, feita no aparelho. Nenhuma taxa vem daqui: os juros
// são os que a pessoa digita (os da proposta do banco dela). Sem seguro, tarifa, TR nem imposto.

export interface PedidoSimulacao {
  valor: number;        // valor do imóvel, R$
  entrada: number;      // R$
  prazoMeses: number;   // número de parcelas
  jurosAnual: number;   // % ao ano, taxa efetiva (a que o banco informa como "efetiva")
}
export interface ResultadoSistema {
  primeira: number;
  ultima: number;
  totalPago: number;
  totalJuros: number;
}
export interface Simulacao {
  financiado: number;
  jurosMensal: number;  // fração (0,01 = 1% ao mês)
  sac: ResultadoSistema;
  price: ResultadoSistema;
}

export const PRAZO_MAXIMO = 420; // limite desta calculadora (35 anos), não regra de banco
export const JUROS_MAXIMO = 50;

// Converte a taxa efetiva anual na mensal equivalente: (1 + a)^(1/12) − 1.
export const jurosMensalDe = (jurosAnualPct: number) => Math.pow(1 + jurosAnualPct / 100, 1 / 12) - 1;

export function problemas(p: PedidoSimulacao): string[] {
  const e: string[] = [];
  const ok = (n: number) => Number.isFinite(n);
  if (!ok(p.valor) || p.valor <= 0) e.push("Informe o valor do imóvel.");
  if (!ok(p.entrada) || p.entrada < 0) e.push("A entrada não pode ser negativa.");
  else if (ok(p.valor) && p.entrada >= p.valor) e.push("A entrada precisa ser menor que o valor do imóvel.");
  if (!ok(p.prazoMeses) || !Number.isInteger(p.prazoMeses) || p.prazoMeses < 1 || p.prazoMeses > PRAZO_MAXIMO) e.push(`O prazo vai de 1 a ${PRAZO_MAXIMO} meses.`);
  if (!ok(p.jurosAnual) || p.jurosAnual < 0 || p.jurosAnual > JUROS_MAXIMO) e.push(`Informe os juros ao ano, de 0% a ${JUROS_MAXIMO}%, como estão na proposta do banco.`);
  return e;
}

// SAC: amortização constante; a parcela começa maior e cai todo mês.
export function sac(financiado: number, i: number, n: number): ResultadoSistema {
  const amort = financiado / n;
  const totalJuros = (i * financiado * (n + 1)) / 2; // soma de i × saldo, com o saldo caindo amort por mês
  return { primeira: amort + financiado * i, ultima: amort * (1 + i), totalPago: financiado + totalJuros, totalJuros };
}

// Price: parcela fixa do começo ao fim.
export function price(financiado: number, i: number, n: number): ResultadoSistema {
  const parcela = i === 0 ? financiado / n : (financiado * i) / (1 - Math.pow(1 + i, -n));
  const totalPago = parcela * n;
  return { primeira: parcela, ultima: parcela, totalPago, totalJuros: totalPago - financiado };
}

export function simular(p: PedidoSimulacao): Simulacao | null {
  if (problemas(p).length) return null;
  const financiado = p.valor - p.entrada;
  const i = jurosMensalDe(p.jurosAnual);
  return { financiado, jurosMensal: i, sac: sac(financiado, i, p.prazoMeses), price: price(financiado, i, p.prazoMeses) };
}
