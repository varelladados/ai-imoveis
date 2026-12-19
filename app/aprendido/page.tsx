"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { esquecer, origemDaMemoria } from "@/nucleo/memorias";
import type { Memoria } from "@/nucleo/tipos";
import { guardado } from "../lib/guardado";

export default function Aprendido() {
  const [lista, setLista] = useState<Memoria[] | null>(null);
  useEffect(() => setLista(guardado.memorias()), []);
  const tirar = (m: Memoria) => { const l = esquecer(guardado.memorias(), m.termo); guardado.salvarMemorias(l); setLista(l); };

  return (
    <>
      <header className="topo">
        <Link className="acao" href="/">← Conversa</Link>
        <span className="espaco" />
        <span className="marca">O que aprendi</span>
      </header>
      <main className="pagina">
        <h1>O que o AÍ! aprendeu com você</h1>
        <p className="sub">Fica guardado neste aparelho e vai junto com cada mensagem da conversa, para eu não perguntar de novo. Se você esquecer um item, pergunto na próxima vez; a busca de agora não muda.</p>
        <ul className="buscas">
          {lista?.map((m) => (
            <li key={m.termo}>
              <h2>“{m.termo}”</h2>
              <p>Para você é: {m.rotulo}</p>
              <p className="sub">{origemDaMemoria(m)}</p>
              <div className="buscas-acoes">
                <button className="acao" onClick={() => tirar(m)} aria-label={`Esquecer: ${m.termo}`}>Esquecer</button>
              </div>
            </li>
          ))}
        </ul>
        {lista?.length === 0 && <p className="vazio">Nada por aqui. Quando uma palavra puder ter mais de um sentido, como “perto do metrô”, eu pergunto o seu e guardo aqui.</p>}
      </main>
    </>
  );
}
