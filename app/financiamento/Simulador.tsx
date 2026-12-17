"use client";
// A simulação roda toda aqui, no navegador: nada é enviado nem guardado.
import { useState } from "react";
import { JUROS_MAXIMO, PRAZO_MAXIMO, problemas, simular, type ResultadoSistema } from "@/nucleo/financiamento";
import { brl } from "@/nucleo/texto";

// "500.000", "500.000,00", "10,5" → número; vazio → NaN
const numero = (s: string) => {
  const t = s.trim().replace(/[R$\s%]/g, "");
  if (!t) return NaN;
  return Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/\.(?=\d{3}(\D|$))/g, ""));
};
const centavos = (n: number) => "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Sistema({ nome, explica, r }: { nome: string; explica: string; r: ResultadoSistema }) {
  const fixa = Math.abs(r.primeira - r.ultima) < 0.005;
  return (
    <section className="fin-sistema" aria-label={nome}>
      <h2>{nome}</h2>
      <p className="sub">{explica}</p>
      <dl>
        {fixa
          ? <div><dt>Parcela</dt><dd>{centavos(r.primeira)}</dd></div>
          : <><div><dt>Primeira parcela</dt><dd>{centavos(r.primeira)}</dd></div><div><dt>Última parcela</dt><dd>{centavos(r.ultima)}</dd></div></>}
        <div><dt>Juros no total</dt><dd>{brl(r.totalJuros)}</dd></div>
        <div><dt>Total pago ao banco</dt><dd>{brl(r.totalPago)}</dd></div>
      </dl>
    </section>
  );
}

export function Simulador({ valorInicial, origem }: { valorInicial?: number; origem?: string }) {
  const [valor, setValor] = useState(valorInicial ? valorInicial.toLocaleString("pt-BR") : "");
  const [entrada, setEntrada] = useState("");
  const [prazo, setPrazo] = useState("");
  const [juros, setJuros] = useState("");
  const pedido = { valor: numero(valor), entrada: entrada.trim() ? numero(entrada) : 0, prazoMeses: numero(prazo), jurosAnual: numero(juros) };
  const s = simular(pedido);
  const faltas = problemas(pedido);
  const comecou = [entrada, prazo, juros].some((x) => x.trim()) || (!valorInicial && !!valor.trim()); // só reclama depois que a pessoa digitou

  return (
    <>
      <form className="fin-campos" onSubmit={(e) => e.preventDefault()}>
        <label>Valor do imóvel (R$)<input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="ex.: 500.000" autoComplete="off" /></label>
        {origem && <small className="sub">Preço do anúncio {origem}.</small>}
        <label>Entrada (R$)<input inputMode="decimal" value={entrada} onChange={(e) => setEntrada(e.target.value)} placeholder="ex.: 100.000" autoComplete="off" /></label>
        <label>Prazo (meses)<input inputMode="numeric" value={prazo} onChange={(e) => setPrazo(e.target.value)} placeholder={`de 1 a ${PRAZO_MAXIMO}`} autoComplete="off" /></label>
        <label>Juros ao ano (%, taxa efetiva)<input inputMode="decimal" value={juros} onChange={(e) => setJuros(e.target.value)} placeholder="o da proposta do seu banco" autoComplete="off" /></label>
      </form>

      {!s && comecou && <ul className="fin-faltas" aria-live="polite">{faltas.map((f) => <li key={f}>{f}</li>)}</ul>}
      {!s && !comecou && <p className="sub">Preencha os quatro campos. Os juros são os da proposta ou da simulação do seu banco; aqui não há taxa sugerida.</p>}

      {s && (
        <div aria-live="polite">
          <p className="fin-financiado">Valor financiado: <b>{brl(s.financiado)}</b> · juros de {(s.jurosMensal * 100).toLocaleString("pt-BR", { maximumFractionDigits: 4 })}% ao mês</p>
          <div className="fin-sistemas">
            <Sistema nome="SAC" explica="Amortização constante: a parcela começa maior e cai todo mês." r={s.sac} />
            <Sistema nome="Price" explica="Parcela fixa do começo ao fim." r={s.price} />
          </div>
        </div>
      )}

      <section className="fin-premissas">
        <h2>O que esta conta considera</h2>
        <ul>
          <li>Os juros que você digita, como taxa efetiva ao ano, convertidos na taxa mensal equivalente: (1 + taxa)<sup>1/12</sup> − 1. Juros de 0% a {JUROS_MAXIMO}%.</li>
          <li>Prazo de 1 a {PRAZO_MAXIMO} meses (limite desta calculadora, não regra de banco).</li>
          <li><b>Não entram:</b> seguros obrigatórios (morte e invalidez, danos ao imóvel), taxa de administração, correção do saldo pela TR ou outro índice, ITBI, registro em cartório, avaliação do imóvel e tarifas. A parcela de verdade é maior.</li>
          <li>Não olha renda, idade, FGTS nem o limite que o banco financia.</li>
          <li>É uma conta indicativa, não proposta nem aprovação de crédito.</li>
          <li>Nada do que você digita sai deste aparelho nem fica guardado: a conta é feita aqui, no navegador.</li>
        </ul>
      </section>
    </>
  );
}
