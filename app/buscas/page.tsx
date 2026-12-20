"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { detalheDaSalva, MAX_BUSCAS, novidades, resumoDasNovidades, sumidos, type BuscaSalva, type Novidades } from "@/nucleo/buscas";
import { tituloDaBusca } from "@/nucleo/historico";
import { brl } from "@/nucleo/texto";
import type { ImovelResumo } from "@/nucleo/tipos";
import { Cartao, useFavoritos } from "../lib/Cartao";
import { guardado } from "../lib/guardado";

const quando = (em: string) => new Date(em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const POR_PEDIDO = 200; // o teto de códigos que a rota aceita

async function pedir(corpo: unknown): Promise<{ itens: ImovelResumo[]; ausentes?: string[] }> {
  const r = await fetch("/api/buscar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

type Situacao = { itens: ImovelResumo[]; n: Novidades } | "falhou";
async function conferir(b: BuscaSalva): Promise<Situacao> {
  try {
    const { itens } = await pedir({ perfil: b.perfil });
    const faltam = sumidos(b, itens), ausentes: string[] = [];
    for (let k = 0; k < faltam.length; k += POR_PEDIDO) ausentes.push(...((await pedir({ ids: faltam.slice(k, k + POR_PEDIDO) })).ausentes ?? []));
    return { itens, n: novidades(b, itens, ausentes) };
  } catch { return "falhou"; }
}

export default function Buscas() {
  const router = useRouter();
  const [lista, setLista] = useState<BuscaSalva[] | null>(null);
  const [situacao, setSituacao] = useState<Record<string, Situacao>>({});
  const { fav, alternar } = useFavoritos();

  const atualizar = useCallback((b: BuscaSalva) => { conferir(b).then((s) => setSituacao((x) => ({ ...x, [b.em]: s }))); }, []);
  useEffect(() => { const l = guardado.buscas(); setLista(l); l.forEach(atualizar); }, [atualizar]);

  const abrir = (b: BuscaSalva) => { guardado.abrirBusca(b); router.push("/resultados"); };
  const jaVi = (b: BuscaSalva, itens: ImovelResumo[]) => {
    const l = guardado.marcarBuscaVista(b.em, itens);
    setLista(l);
    const nova = l.find((x) => x.em === b.em);
    if (nova) setSituacao((x) => ({ ...x, [b.em]: { itens, n: novidades(nova, itens, []) } }));
  };
  const apagar = (b: BuscaSalva) => {
    if (!confirm(`Apagar deste aparelho a busca salva "${tituloDaBusca(b.perfil)}"? Não dá para desfazer.`)) return;
    setLista(guardado.apagarBusca(b.em));
  };

  return (
    <>
      <header className="topo">
        <Link className="acao" href="/">← Conversa</Link>
        <span className="espaco" />
        <span className="marca">Buscas salvas</span>
      </header>
      <main className="pagina">
        <h1>{lista == null ? "Abrindo…" : `${lista.length} ${lista.length === 1 ? "busca salva" : "buscas salvas"}`}</h1>
        <p className="sub">Ficam só neste aparelho, até {MAX_BUSCAS}. O que mudou aparece quando você abre esta tela; ainda não há aviso com o app fechado.</p>
        <ul className="buscas">
          {lista?.map((b) => {
            const titulo = tituloDaBusca(b.perfil), detalhe = detalheDaSalva(b.perfil), s = situacao[b.em];
            const resumo = s && s !== "falhou" ? resumoDasNovidades(s.n) : "";
            return (
              <li key={b.em}>
                <h2>{titulo}</h2>
                {detalhe && <p>{detalhe}</p>}
                <p className="novidades" role="status">
                  {s == null ? "Conferindo o que mudou…" : s === "falhou" ? "Não consegui conferir agora." : resumo || "Nada mudou"}
                </p>
                <p className="sub">desde {quando(b.vista)}{s && s !== "falhou" ? ` · ${s.itens.length} ${s.itens.length === 1 ? "imóvel agora" : "imóveis agora"}` : ""}</p>
                {s && s !== "falhou" && (
                  <div className="cartoes">
                    {s.n.novos.map((i) => <Cartao key={i.id} i={i} favorito={!!fav[i.id]} aoFavoritar={alternar}><p className="mudanca">novo nesta busca</p></Cartao>)}
                    {s.n.baixaram.map(({ imovel: i, era }) => <Cartao key={i.id} i={i} favorito={!!fav[i.id]} aoFavoritar={alternar}><p className="mudanca">baixou {brl(era - i.valor)}; era {brl(era)}</p></Cartao>)}
                    {s.n.subiram.map(({ imovel: i, era }) => <Cartao key={i.id} i={i} favorito={!!fav[i.id]} aoFavoritar={alternar}><p className="mudanca">subiu {brl(i.valor - era)}; era {brl(era)}</p></Cartao>)}
                  </div>
                )}
                <div className="buscas-acoes">
                  {s === "falhou" && <button className="acao forte" onClick={() => atualizar(b)} aria-label={`Tentar de novo: ${titulo}`}>Tentar de novo</button>}
                  {s && s !== "falhou" && resumo && <button className="acao forte" onClick={() => jaVi(b, s.itens)} aria-label={`Já vi: ${titulo}`}>Já vi</button>}
                  <button className="acao" onClick={() => abrir(b)} aria-label={`Abrir: ${titulo}`}>Abrir</button>
                  <button className="acao" onClick={() => apagar(b)} aria-label={`Apagar: ${titulo}`}>Apagar</button>
                </div>
              </li>
            );
          })}
        </ul>
        {lista?.length === 0 && <p className="vazio">Nenhuma busca salva. Na lista de resultados, toque em "Salvar esta busca".</p>}
      </main>
    </>
  );
}
