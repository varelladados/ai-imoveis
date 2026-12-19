import type { Metadata } from "next";
import Link from "next/link";
import { fontePadrao } from "@/nucleo/fontes";
import { codigosDoEndereco } from "@/nucleo/codigos";
import { Simulador } from "./Simulador";

export const metadata: Metadata = {
  title: "Simular financiamento · AÍ! Imóveis",
  description: "A conta do financiamento em SAC e Price, com os juros que você informa. Nada sai do seu aparelho.",
};

// /financiamento?id=F0001 já traz o preço do anúncio (o endereço leva só o código do anúncio).
export default async function Financiamento({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  const [id] = codigosDoEndereco((await searchParams).id, 1);
  const i = id ? await (await fontePadrao()).porId(id) : null;
  const doAnuncio = i && i.intencao === "comprar" ? i : null;
  return (
    <>
      <header className="topo">
        <Link className="acao" href={doAnuncio ? `/imovel/${doAnuncio.id}` : "/"}>{doAnuncio ? "← Imóvel" : "← Conversa"}</Link>
        <span className="espaco" />
        <span className="marca">Financiamento</span>
      </header>
      <main className="pagina">
        <h1>Simular financiamento</h1>
        <p className="sub">A conta das parcelas em SAC e Price. Você informa os juros; o resto é aritmética.</p>
        <p><Link className="trilha-link" href="/financiamento/trilha">Veja as etapas, da simulação às chaves</Link></p>
        <Simulador valorInicial={doAnuncio?.preco} origem={doAnuncio?.id} />
      </main>
    </>
  );
}
