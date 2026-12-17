import type { Metadata } from "next";
import Link from "next/link";
import { fontePadrao } from "@/nucleo/fontes";
import { ordenar, resumir } from "@/nucleo/aderencia";
import { codigosDoEndereco, MAX_LISTA } from "@/nucleo/codigos";
import { perfilVazio, type Imovel } from "@/nucleo/tipos";
import { Lista } from "./Lista";

export const metadata: Metadata = { title: "Lista de imóveis · AÍ! Imóveis" };

// /lista?ids=F0001,F0002: uma lista que alguém compartilhou. O endereço leva só os códigos dos
// anúncios; anotações e busca de quem mandou ficam no aparelho dela.
export default async function ListaCompartilhada({ searchParams }: { searchParams: Promise<{ ids?: string | string[] }> }) {
  const ids = codigosDoEndereco((await searchParams).ids, MAX_LISTA);
  const fonte = await fontePadrao();
  const achados = (await Promise.all(ids.map((id) => fonte.porId(id)))).filter((i): i is Imovel => !!i);
  const perfil = perfilVazio();
  // a lista não vem com busca: "atende tudo" (a uma busca vazia) não diria nada a quem recebe
  const itens = ordenar(achados, perfil).map((a) => resumir(a, perfil)).map((r) => ({ ...r, etiquetas: r.etiquetas.filter((e) => e !== "atende tudo") }));
  const ausentes = ids.length - achados.length;

  return (
    <>
      <header className="topo">
        <Link className="acao" href="/">← Conversa</Link>
        <span className="espaco" />
        <span className="marca">Lista compartilhada</span>
      </header>
      <main className="pagina">
        <h1>{itens.length === 0 ? "Lista vazia" : `${itens.length} ${itens.length === 1 ? "imóvel" : "imóveis"} que mandaram para você`}</h1>
        <p className="sub">Toque no coração para guardar nos seus favoritos, neste aparelho.</p>
        {ausentes > 0 && <p className="sub">{ausentes === 1 ? "1 imóvel da lista saiu da base." : `${ausentes} imóveis da lista saíram da base.`}</p>}
        {itens.length > 0 ? <Lista itens={itens} /> : <p className="vazio">Nenhum destes imóveis está mais na base. <Link href="/" style={{ textDecoration: "underline" }}>Começar uma busca</Link></p>}
        {achados.some((i) => i.fonte === "seed") && <p className="aviso">Demonstração: os imóveis são fictícios.</p>}
      </main>
    </>
  );
}
