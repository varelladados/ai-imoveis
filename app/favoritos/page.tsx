"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ImovelResumo } from "@/nucleo/tipos";
import { guardado } from "../lib/guardado";
import { Cartao, useFavoritos } from "../lib/Cartao";
import { MAX_COMPARAR } from "@/nucleo/comparar";
import { foraDoAr } from "@/nucleo/favoritos";
import { caminhoDaLista, MAX_LISTA } from "@/nucleo/codigos";
import { Compartilhar } from "../lib/Compartilhar";

export default function Favoritos() {
  const { fav, alternar, anotar, nomear } = useFavoritos();
  const [itens, setItens] = useState<ImovelResumo[] | null>(null);
  const [ausentes, setAusentes] = useState<string[]>([]);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [falhou, setFalhou] = useState(false);
  const ids = Object.keys(fav).join(",");

  useEffect(() => {
    const lista = Object.keys(guardado.favoritos());
    if (!lista.length) { setItens([]); return; }
    fetch("/api/buscar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: lista, perfil: guardado.perfil() ?? undefined }) })
      .then((r) => r.json()).then((d) => {
        const achados: ImovelResumo[] = d.itens ?? [];
        setItens(achados); setAusentes(d.ausentes ?? []); nomear(achados);
        if (achados.length >= 2 && achados.length <= MAX_COMPARAR) setMarcados(achados.map((i) => i.id)); // poucos: já vêm marcados
      })
      .catch(() => setFalhou(true)); // sem internet: avisa em vez de ficar em "Abrindo…"
  }, []);

  const apagarTudo = () => {
    if (!confirm("Apagar deste aparelho a conversa, as buscas anteriores, as buscas salvas, os favoritos e o que o AÍ! aprendeu com você?")) return;
    guardado.apagarTudo(); location.href = "/";
  };
  const visiveis = itens?.filter((i) => ids.split(",").includes(i.id)) ?? [];
  const sairam = foraDoAr(fav, ausentes);
  const tirar = (id: string, titulo: string) => {
    if (fav[id]?.nota && !confirm(`Tirar "${titulo}" dos favoritos? A anotação vai junto e não dá para desfazer.`)) return;
    alternar(id);
  };
  const paraComparar = marcados.filter((id) => visiveis.some((i) => i.id === id));
  const marcar = (id: string) => setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length >= MAX_COMPARAR ? m : [...m, id]));

  return (
    <>
      <header className="topo">
        <Link className="acao" href="/">← Conversa</Link>
        <span className="espaco" />
        <span className="marca">Favoritos</span>
      </header>
      <main className="pagina">
        <h1>{falhou ? "Sem conexão" : itens == null ? "Abrindo…" : `${visiveis.length} ${visiveis.length === 1 ? "imóvel guardado" : "imóveis guardados"}`}</h1>
        <p className="sub">Ficam só neste aparelho. Toque no coração para tirar.</p>
        {falhou && <p className="vazio">Não deu para carregar os imóveis sem internet. Seus {Object.keys(fav).length} favoritos e as anotações continuam guardados aqui.</p>}
        <div className="cartoes lista">
          {visiveis.map((i) => (
            <Cartao key={i.id} i={i} favorito aoFavoritar={alternar}>
              <textarea className="nota-fav" rows={1} placeholder="Sua anotação" aria-label={`Anotação sobre ${i.titulo}`} value={fav[i.id]?.nota ?? ""} onChange={(e) => anotar(i.id, e.target.value)} />
              {visiveis.length >= 2 && (
                <label className="comparar-marca">
                  <input type="checkbox" checked={paraComparar.includes(i.id)} disabled={!paraComparar.includes(i.id) && paraComparar.length >= MAX_COMPARAR} onChange={() => marcar(i.id)} />
                  comparar
                </label>
              )}
            </Cartao>
          ))}
        </div>
        {visiveis.length >= 2 && (
          paraComparar.length >= 2
            ? <Link className="botao" style={{ marginTop: 16 }} href={`/comparar?ids=${paraComparar.join(",")}`}>Comparar {paraComparar.length} lado a lado</Link>
            : <p className="sub" style={{ marginTop: 16 }}>Marque "comparar" em dois a {MAX_COMPARAR} imóveis para vê-los lado a lado.</p>
        )}
        {visiveis.length > 0 && (
          <>
            <Compartilhar caminho={caminhoDaLista(visiveis.map((i) => i.id))} titulo="Imóveis que separei no AÍ! Imóveis" rotulo="Compartilhar a lista" />
            <p className="sub">O link leva só os códigos dos anúncios{visiveis.length > MAX_LISTA ? ` (os primeiros ${MAX_LISTA})` : ""}; suas anotações não vão junto.</p>
          </>
        )}
        {sairam.length > 0 && (
          <section aria-labelledby="sairam" style={{ marginTop: 24 }}>
            <h2 id="sairam">{sairam.length === 1 ? "1 anúncio saiu do ar" : `${sairam.length} anúncios saíram do ar`}</h2>
            <p className="sub">Não estão mais na base. Ficam aqui, com a sua anotação, até você tirar.</p>
            <ul className="buscas">
              {sairam.map((s) => (
                <li key={s.id}>
                  <h3>{s.titulo}</h3>
                  {s.nota && <p style={{ whiteSpace: "pre-wrap" }}>{s.nota}</p>}
                  <div className="buscas-acoes"><button className="acao" onClick={() => tirar(s.id, s.titulo)} aria-label={`Tirar dos favoritos: ${s.titulo}`}>Tirar dos favoritos</button></div>
                </li>
              ))}
            </ul>
          </section>
        )}
        {itens?.length === 0 && !sairam.length && <p className="vazio">Nada guardado ainda. Na lista de resultados, toque no coração de um imóvel.</p>}
        <Link className="botao claro" style={{ marginTop: 28 }} href="/buscas">Buscas salvas</Link>
        <Link className="botao claro" href="/aprendido">O que o AÍ! aprendeu com você</Link>
        <button className="botao claro" onClick={apagarTudo}>Apagar tudo deste aparelho</button>
      </main>
    </>
  );
}
