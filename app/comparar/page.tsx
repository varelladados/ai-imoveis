import type { Metadata } from "next";
import Link from "next/link";
import { fontePadrao } from "@/nucleo/fontes";
import { comparar, idsParaComparar, MAX_COMPARAR } from "@/nucleo/comparar";
import type { Imovel } from "@/nucleo/tipos";

export const metadata: Metadata = { title: "Comparar imóveis · AÍ! Imóveis" };

// /comparar?ids=F0001,F0002: o endereço leva só os códigos dos anúncios, nada de quem compara.
export default async function Comparar({ searchParams }: { searchParams: Promise<{ ids?: string | string[] }> }) {
  const ids = idsParaComparar((await searchParams).ids);
  const fonte = await fontePadrao();
  const achados = (await Promise.all(ids.map((id) => fonte.porId(id)))).filter((i): i is Imovel => !!i);
  const ausentes = ids.length - achados.length;
  const c = comparar(achados);
  const ficticio = achados.some((i) => i.fonte === "seed");

  return (
    <>
      <header className="topo">
        <Link className="acao" href="/favoritos">← Favoritos</Link>
        <span className="espaco" />
        <span className="marca">Comparar</span>
      </header>
      <main className="pagina">
        <h1>{achados.length < 2 ? "Escolha pelo menos dois imóveis" : `${achados.length} imóveis lado a lado`}</h1>
        <p className="sub">Até {MAX_COMPARAR} por vez. Em verde, o menor valor da linha. O que o anúncio não informa aparece como &quot;não informa&quot;.</p>
        {c.avisos.map((a) => <p key={a} className="nota-alerta">{a}</p>)}
        {ausentes > 0 && <p className="sub">{ausentes === 1 ? "1 imóvel saiu da base e não aparece." : `${ausentes} imóveis saíram da base e não aparecem.`}</p>}
        {achados.length >= 2 && (
          <div className="comparar" role="region" aria-label="Tabela de comparação" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col"><span className="sr">Característica</span></th>
                  {c.cabecalho.map((h) => (
                    <th key={h.id} scope="col"><Link href={`/imovel/${h.id}`}>{h.titulo}</Link><small>{h.bairro} · {h.id}</small></th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {c.linhas.map((l) => (
                  <tr key={l.rotulo}>
                    <th scope="row">{l.rotulo}</th>
                    {l.valores.map((v, k) => (
                      <td key={k} className={l.menor?.includes(k) ? "menor" : v === "não informa" ? "falta" : undefined}>
                        {v}{l.menor?.includes(k) && <span className="sr"> (o menor)</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {achados.length < 2 && <p className="vazio">Nos favoritos, marque &quot;comparar&quot; em dois a {MAX_COMPARAR} imóveis. <Link href="/favoritos" style={{ textDecoration: "underline" }}>Ir aos favoritos</Link></p>}
        {ficticio && <p className="aviso">Demonstração: os imóveis são fictícios.</p>}
      </main>
    </>
  );
}
