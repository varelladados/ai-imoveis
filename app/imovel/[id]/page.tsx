import Link from "next/link";
import { notFound } from "next/navigation";
import { fontePadrao } from "@/nucleo/fontes";
import { custoMensal, foraDoCusto } from "@/nucleo/aderencia";
import { contatoDoImovel } from "@/nucleo/contato";
import { brl, NOME_TIPO, ROTULOS, rotuloAtributo } from "@/nucleo/texto";
import { tagsDoImovel } from "@/nucleo/vibes";
import { Guardar } from "./Guardar";
import { CopiarFicha } from "./CopiarFicha";
import { PedirVisita } from "./PedirVisita";
import { fichaParaIA } from "@/nucleo/ficha";
import { Mapa } from "../../lib/Mapa";
import { pontosDoMapa } from "@/nucleo/mapa";
import { Compartilhar } from "../../lib/Compartilhar";
import { caminhoDoImovel } from "@/nucleo/codigos";

export default async function PaginaDoImovel({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const i = await (await fontePadrao()).porId(id);
  if (!i) notFound();
  const nome = NOME_TIPO[i.tipo];
  const titulo = `${nome[0].toUpperCase()}${nome.slice(1)} · ${i.endereco}`;
  const aluguel = i.intencao === "alugar";
  const anuncio = `${i.id} (${titulo}, ${i.bairro})`;
  const contato = contatoDoImovel(i, `Olá! Vi no AÍ! Imóveis o anúncio ${anuncio} e queria mais informações.`);
  const carac: [string, string][] = [];
  if (i.quartos !== 0) carac.push(["Quartos", i.quartos == null ? "não informa" : String(i.quartos)]);
  if (i.suites) carac.push(["Suítes", String(i.suites)]);
  carac.push(["Área", i.area == null ? "não informa" : `${i.area} m²`], ["Vagas", i.vagas == null ? "não informa" : i.vagas ? String(i.vagas) : "sem vaga"]);
  for (const [k, v] of Object.entries(i.atributos)) {
    if (k === "andar") carac.push(["Andar", v === 0 ? "térreo" : `${v}º`]);
    else if (k === "metro_m") carac.push(["Metrô", `a ${v} m`]);
    else if (typeof v === "boolean") carac.push([ROTULOS[k]?.replace(/^./, (c) => c.toUpperCase()) ?? k, v ? "sim" : "não"]);
    else carac.push([ROTULOS[k]?.replace(/^./, (c) => c.toUpperCase()) ?? k, rotuloAtributo(k, v)]);
  }
  const tags = tagsDoImovel(i);
  return (
    <>
      <header className="topo">
        <Link className="acao" href="/resultados">← Resultados</Link>
        <span className="espaco" />
        <Link className="acao" href="/">Conversa</Link>
      </header>
      <main className="pagina">
        <div className={`capa foto ${i.tipo}`}>{i.fonte === "seed" ? "Imóvel fictício · sem foto" : nome}</div>
        <h1>{titulo}</h1>
        <p className="sub">{i.bairro}{i.regiao !== i.bairro ? ` · ${i.regiao}` : ""} · anúncio {i.id}</p>
        <div className="valores">
          <div><span>{aluguel ? "Aluguel" : "Valor"}</span><span>{brl(i.preco)}{aluguel ? "/mês" : ""}</span></div>
          <div><span>Condomínio</span><span>{i.condominio == null ? "não informa" : i.condominio ? `${brl(i.condominio)}/mês` : "não tem"}</span></div>
          <div><span>IPTU</span><span>{i.iptu == null ? "não informa" : `${brl(i.iptu)}${aluguel ? "/mês" : "/ano"}`}</span></div>
          {aluguel && <div className="total"><span>Total por mês{foraDoCusto(i).length > 0 && `, sem ${foraDoCusto(i).join(" e ")}`}</span><span>{brl(custoMensal(i))}</span></div>}
        </div>
        <p>{i.descricao}</p>
        <div className="caracteristicas">
          {carac.map(([k, v]) => <div key={k}><small>{k}</small>{v}</div>)}
        </div>
        <Mapa pontos={pontosDoMapa([i]).pontos} ficticio={i.fonte === "seed"} />
        {tags.length > 0 && (
          <section className="combina" aria-labelledby="combina">
            <h2 id="combina">Combina com quem procura</h2>
            <ul>{tags.map((t) => <li key={t.chave}><strong>{t.rotulo}</strong> <small>{t.motivos.join(", ")}</small></li>)}</ul>
            <p className="sub">Deduzido do que o anúncio informa.</p>
          </section>
        )}
        <p className="sub">Anunciante: {i.anunciante}. O que não aparece acima o anúncio não informa.</p>
        <Guardar id={i.id} titulo={titulo} />
        <Compartilhar caminho={caminhoDoImovel(i.id)} titulo={` · AÍ! Imóveis`} rotulo="Compartilhar este imóvel" />
        <CopiarFicha texto={fichaParaIA(i)} />
        {!aluguel && <Link className="botao claro" href={`/financiamento?id=${i.id}`}>Simular financiamento</Link>}
        {contato.tipo === "anuncio" && <a className="botao" href={contato.href} target="_blank" rel="noopener noreferrer">Ver o anúncio original</a>}
        {contato.tipo === "whatsapp" && <a className="botao" href={contato.href} target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a>}
        {contato.tipo === "whatsapp" && <PedirVisita anuncio={anuncio} imovel={{ intencao: i.intencao, tipo: i.tipo }} whatsapp={contato.href.split("?")[0]} />}
        {i.fonte === "seed" && <p className="aviso">Demonstração: este imóvel é fictício e não tem contato.</p>}
      </main>
    </>
  );
}
