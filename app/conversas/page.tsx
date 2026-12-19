"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { detalheDaBusca, MAX_CONVERSAS, tituloDaBusca, type ConversaGuardada } from "@/nucleo/historico";
import { guardado } from "../lib/guardado";

const quando = (em: string) => new Date(em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function Conversas() {
  const router = useRouter();
  const [lista, setLista] = useState<ConversaGuardada[] | null>(null);
  useEffect(() => setLista(guardado.historico()), []);

  const retomar = (em: string) => { guardado.retomarConversa(em); router.push("/"); };
  const apagar = (c: ConversaGuardada) => {
    if (!confirm(`Apagar deste aparelho a busca "${tituloDaBusca(c.perfil)}"? Não dá para desfazer.`)) return;
    setLista(guardado.apagarDoHistorico(c.em));
  };

  return (
    <>
      <header className="topo">
        <Link className="acao" href="/">← Conversa</Link>
        <span className="espaco" />
        <span className="marca">Buscas anteriores</span>
      </header>
      <main className="pagina">
        <h1>{lista == null ? "Abrindo…" : `${lista.length} ${lista.length === 1 ? "busca guardada" : "buscas guardadas"}`}</h1>
        <p className="sub">Ficam só neste aparelho, as {MAX_CONVERSAS} mais recentes. Ao retomar uma, a conversa de agora vem para cá.</p>
        <ul className="buscas">
          {lista?.map((c) => {
            const titulo = tituloDaBusca(c.perfil), detalhe = detalheDaBusca(c.perfil), n = c.estado.ultimaContagem;
            return (
              <li key={c.em}>
                <h2>{titulo}</h2>
                {detalhe && <p>{detalhe}</p>}
                <p className="sub">{quando(c.em)}{n ? ` · ${n === 1 ? "era 1 imóvel" : `eram ${n} imóveis`}` : ""}</p>
                <div className="buscas-acoes">
                  <button className="acao forte" onClick={() => retomar(c.em)} aria-label={`Retomar: ${titulo}, ${quando(c.em)}`}>Retomar</button>
                  <button className="acao" onClick={() => apagar(c)} aria-label={`Apagar: ${titulo}, ${quando(c.em)}`}>Apagar</button>
                </div>
              </li>
            );
          })}
        </ul>
        {lista?.length === 0 && <p className="vazio">Nada por aqui ainda. Quando você tocar em "Nova busca", a conversa anterior fica guardada aqui.</p>}
      </main>
    </>
  );
}
