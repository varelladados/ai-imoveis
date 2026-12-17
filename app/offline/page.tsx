import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sem conexão · AÍ! Imóveis" };

// Mostrada pelo service worker (public/sw.js) quando não há internet e a página pedida
// ainda não tinha sido aberta neste aparelho.
export default function SemConexao() {
  return (
    <>
      <header className="topo">
        <span className="marca"><b>AÍ!</b> Imóveis</span>
      </header>
      <main className="pagina">
        <h1>Sem conexão</h1>
        <p className="sub">Esta página ainda não tinha sido aberta neste aparelho, então não há cópia dela.</p>
        <p>Sua conversa, seus favoritos e suas anotações continuam guardados aqui. Quando a internet voltar, é só continuar.</p>
        <p className="sub">As páginas que você já abriu abrem sem internet com o que tinham da última vez; a busca e a lista de imóveis precisam de conexão.</p>
        <a className="botao" href="/">Tentar de novo</a>
      </main>
    </>
  );
}
