"use client";
import Link from "next/link";
import { useState } from "react";
import type { TipoImovel } from "@/nucleo/tipos";
import type { FichaOpiniao, Opiniao } from "@/nucleo/opiniao";
import { brl, NOME_TIPO, plural } from "@/nucleo/texto";

interface Corretor { nome: string; creci: string; whatsapp: string }
const TIPOS: TipoImovel[] = ["apartamento", "casa", "cobertura", "kitnet", "lote", "sala_comercial"];
const NOME_CAMPO: Record<string, string> = { tipo: "o tipo do imóvel", bairro: "o bairro", area: "a área em m²" };
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const vazia = (): FichaOpiniao => ({ tipo: null, bairro: null, area: null, quartos: null });

function descreve(f: FichaOpiniao) {
  return [f.tipo && NOME_TIPO[f.tipo], f.bairro, f.area && `${f.area} m²`, f.quartos != null && plural(f.quartos, "quarto", "quartos")].filter(Boolean).join(", ");
}

export function QuantoVale({ bairros, ficticio, corretor }: { bairros: string[]; ficticio: boolean; corretor: Corretor }) {
  const [texto, setTexto] = useState("");
  const [ficha, setFicha] = useState<FichaOpiniao>(vazia());
  const [opiniao, setOpiniao] = useState<Opiniao | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function pedir(comTexto: boolean) {
    setCarregando(true); setErro("");
    try {
      const r = await fetch("/api/quanto-vale", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(comTexto ? { texto, ficha: vazia() } : { ficha }),
      });
      if (!r.ok) throw new Error();
      const { opiniao: o } = (await r.json()) as { opiniao: Opiniao };
      setOpiniao(o); setFicha(o.ficha);
    } catch { setErro("Não consegui calcular agora. Tente de novo."); }
    finally { setCarregando(false); }
  }

  const muda = (k: keyof FichaOpiniao, v: string) =>
    setFicha((f) => ({ ...f, [k]: v === "" ? null : k === "area" || k === "quartos" ? Number(v) : v }));

  const quemAssina = corretor.nome && corretor.creci ? `${corretor.nome}, CRECI ${corretor.creci}` : "";
  const mensagem = () => {
    const sobre = descreve(ficha) || "meu imóvel";
    const faixa = opiniao?.ok ? ` A página deu de ${brl(opiniao.min)} a ${brl(opiniao.max)}.` : "";
    return `Olá${corretor.nome ? ", " + corretor.nome.split(" ")[0] : ""}! Vi a opinião de mercado no seu site para ${sobre}.${faixa} Quero conversar sobre vender.`;
  };
  const botaoConversa = corretor.whatsapp ? (
    <a className="botao" href={`https://wa.me/${corretor.whatsapp}?text=${encodeURIComponent(mensagem())}`} target="_blank" rel="noopener">
      Quero conversar pelo WhatsApp
    </a>
  ) : null;

  return (
    <>
      <header className="topo">
        <Link className="marca" href="/"><b>AÍ!</b> Imóveis</Link>
        <span className="espaco" />
      </header>
      <main className="pagina qv">
        <h1>Quanto vale o seu imóvel?</h1>
        <p className="sub">Uma opinião de mercado na hora, a partir de imóveis parecidos à venda. Sem cadastro: esta página não guarda nada do que você escreve.</p>
        {ficticio && <p className="qv-faixa-aviso" role="note">Protótipo: os imóveis usados na conta são fictícios. A faixa ainda não vale para o seu imóvel.</p>}

        <label className="qv-rotulo" htmlFor="qv-texto">Descreva o imóvel do seu jeito</label>
        <textarea id="qv-texto" className="qv-texto" rows={3} maxLength={500} value={texto} onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: apartamento de 3 quartos, 90 m², na Asa Norte" />
        <button className="botao" disabled={carregando || !texto.trim()} onClick={() => pedir(true)}>{carregando ? "Calculando..." : "Ver a faixa"}</button>

        {opiniao && (
          <section className="qv-ficha" aria-label="O que eu entendi">
            <h2>O que eu entendi <small>corrija se precisar</small></h2>
            <div className="qv-campos">
              <label>Tipo
                <select value={ficha.tipo ?? ""} onChange={(e) => muda("tipo", e.target.value)}>
                  <option value="">escolha</option>
                  {TIPOS.map((t) => <option key={t} value={t}>{NOME_TIPO[t]}</option>)}
                </select>
              </label>
              <label>Bairro
                <select value={ficha.bairro ?? ""} onChange={(e) => muda("bairro", e.target.value)}>
                  <option value="">escolha</option>
                  {[...new Set([...(ficha.bairro ? [ficha.bairro] : []), ...bairros])].map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>
              <label>Área (m²)
                <input type="number" inputMode="numeric" min={15} max={5000} value={ficha.area ?? ""} onChange={(e) => muda("area", e.target.value)} />
              </label>
              <label>Quartos
                <input type="number" inputMode="numeric" min={0} max={9} value={ficha.quartos ?? ""} onChange={(e) => muda("quartos", e.target.value)} />
              </label>
            </div>
            <button className="botao claro" disabled={carregando} onClick={() => pedir(false)}>Refazer com estes dados</button>
          </section>
        )}

        {erro && <p className="qv-erro" role="alert">{erro}</p>}

        {opiniao && opiniao.ok && (
          <section className="qv-resultado" aria-live="polite">
            <p className="qv-pre">Imóveis parecidos com o seu estão pedindo</p>
            <p className="qv-faixa">{brl(opiniao.min)} a {brl(opiniao.max)}</p>
            <p className="qv-detalhe">Meio da faixa: {brl(opiniao.meio)} · de {brl(opiniao.m2Min)} a {brl(opiniao.m2Max)} por m²</p>
            <p className="qv-detalhe">Com base em {plural(opiniao.usados, "imóvel parecido", "imóveis parecidos")} à venda em {opiniao.ficha.bairro}. Alguns deles:</p>
            <ul className="qv-comps">
              {opiniao.comparaveis.map((c) => (
                <li key={c.id}>
                  <span>{maiuscula(NOME_TIPO[c.tipo])} · {c.area} m²{c.quartos ? ` · ${plural(c.quartos, "quarto", "quartos")}` : ""}</span>
                  <b>{brl(c.preco)}</b>
                  <small>{brl(c.m2)}/m²</small>
                </li>
              ))}
            </ul>
            <p className="qv-detalhe">É preço pedido em anúncio, não preço de venda: a negociação costuma fechar abaixo. Estado de conservação, andar, vista e reforma mudam o valor, e esta conta não vê isso.</p>
            {botaoConversa}
          </section>
        )}

        {opiniao && !opiniao.ok && (
          <section className="qv-resultado qv-nao-sei" aria-live="polite">
            {opiniao.motivo === "falta_dado" ? (
              <p>Para dar uma faixa, preciso de {opiniao.faltam.map((k) => NOME_CAMPO[k]).join(", ").replace(/, ([^,]*)$/, " e $1")}. Preencha acima e toque em Refazer.</p>
            ) : (
              <>
                <p className="qv-faixa">Não sei</p>
                <p>{opiniao.achados ? `Achei só ${plural(opiniao.achados, "imóvel parecido", "imóveis parecidos")}` : "Não achei imóvel parecido"} à venda em {opiniao.ficha.bairro}. Com menos de 3, qualquer número seria chute.</p>
                <p>Uma conversa resolve: olhando o imóvel, dá para dizer muito mais.</p>
                {botaoConversa}
              </>
            )}
          </section>
        )}

        <footer className="qv-legal">
          <p><b>Opinião de mercado, não é laudo de avaliação.</b> Laudo segue a norma NBR 14.653 e é outro serviço. A faixa não é promessa de venda.</p>
          <p>{quemAssina ? `Corretor responsável: ${quemAssina}.` : "Corretor responsável: nome e CRECI ainda não configurados neste protótipo."}</p>
          {!corretor.whatsapp && <p>O botão de conversa pelo WhatsApp aparece quando o número do corretor for configurado.</p>}
        </footer>
      </main>
    </>
  );
}
