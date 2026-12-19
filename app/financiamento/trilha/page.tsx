import type { Metadata } from "next";
import Link from "next/link";
import { CONFERIDO_EM, DADOS_DA_SIMULACAO, FONTES, MARCOS } from "@/nucleo/trilha";

export const metadata: Metadata = {
  title: "Financiamento em sete marcos · AÍ! Imóveis",
  description: "Da simulação às chaves: o que acontece em cada etapa do financiamento, com a fonte oficial de cada regra.",
};

// Página estática: sem formulário, sem pedido à rede e sem guardar nada.
export default function Trilha() {
  return (
    <>
      <header className="topo">
        <Link className="acao" href="/financiamento">← Simular</Link>
        <span className="espaco" />
        <span className="marca">Financiamento</span>
      </header>
      <main className="pagina trilha">
        <h1>Da simulação às chaves, em sete marcos</h1>
        <p className="sub">O que acontece em cada etapa e o que fazer. A ordem pode variar de um banco para outro.</p>

        <nav aria-label="Os sete marcos">
          <ol className="trilha-indice">
            {MARCOS.map((m, i) => <li key={m.nome}><a href={`#marco-${i + 1}`}><b>{i + 1}</b> {m.nome}</a></li>)}
          </ol>
        </nav>

        {MARCOS.map((m, i) => (
          <section className="trilha-marco" id={`marco-${i + 1}`} key={m.nome} aria-labelledby={`titulo-${i + 1}`}>
            <h2 id={`titulo-${i + 1}`}><span className="trilha-numero">{i + 1}</span> {m.nome}</h2>
            <p>{m.resumo}</p>
            <h3>O que fazer</h3>
            <ul>{m.fazer.map((t) => <li key={t}>{t}</li>)}</ul>
            {i === 0 && (
              <details className="trilha-dados">
                <summary>O que ter em mãos para simular</summary>
                <p className="sub">Com dado faltando, a simulação sai bonita e erra. Nada disto é pedido aqui: é para levar ao banco.</p>
                {DADOS_DA_SIMULACAO.map((g) => <div key={g.grupo}><h4>{g.grupo}</h4><ul>{g.itens.map((t) => <li key={t}>{t}</li>)}</ul></div>)}
              </details>
            )}
            <h3>O que diz a regra</h3>
            <ul className="trilha-regras">
              {m.regras.map((r) => (
                <li key={r.texto}>{r.texto}{" "}
                  <a href={FONTES[r.fonte].url} target="_blank" rel="noopener noreferrer">{FONTES[r.fonte].nome}{r.onde ? `, ${r.onde}` : ""}</a>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <Link className="botao" href="/financiamento">Simular financiamento</Link>
        <section className="fin-premissas">
          <h2>Sobre esta página</h2>
          <ul>
            <li>Regras conferidas nas fontes oficiais em {CONFERIDO_EM}. Elas mudam: antes de decidir, abra a fonte e confirme com o banco e o cartório.</li>
            <li>Onde aparece a Caixa, a regra é dela; outro banco pode fazer diferente. Programas habitacionais, como o Minha Casa, Minha Vida, têm regras próprias que não estão aqui.</li>
            <li>É informação geral, não proposta de crédito nem orientação jurídica.</li>
            <li>Esta página não pede nem guarda nenhum dado seu.</li>
          </ul>
        </section>
      </main>
    </>
  );
}
