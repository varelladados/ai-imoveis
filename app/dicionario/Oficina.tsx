"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { montarFormas, type Entrada } from "@/nucleo/dicionario";
import { aplicarRascunho, efeito, experimentar, lerRascunho, montarArquivo, mudancas, porSinonimo, problemaDoSinonimo, rascunhoVazio, tirarSinonimo, type Rascunho } from "@/nucleo/oficina";
import { normalizar } from "@/nucleo/texto";
import { VIBES } from "@/nucleo/vibes";

const CHAVE = "ai.oficina";
const GRUPOS: [Entrada["k"], string][] = [["intencao", "Intenção"], ["tipo", "Tipo"], ["regiao", "Região"], ["bairro", "Bairro"], ["attr", "Característica"], ["set", "Outros campos"], ["ambiguo", "O app pergunta"]];
const vibes: Entrada[] = VIBES.map((x) => ({ t: x.t, v: x.v, r: "popular", k: "attr", chave: `vibe_${x.id}`, val: true, peso: "desejavel" }));

export default function Oficina({ bruto }: { bruto: string }) {
  const originais = useMemo(() => (JSON.parse(bruto) as { termos: Entrada[] }).termos, [bruto]);
  const todas = useMemo(() => [...originais, ...vibes], [originais]);
  const [r, setR] = useState<Rascunho>(rascunhoVazio);
  const [frase, setFrase] = useState("");
  const [filtro, setFiltro] = useState("");
  const [novo, setNovo] = useState<Record<string, string>>({});
  const [recado, setRecado] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");

  useEffect(() => { try { setR(lerRascunho(JSON.parse(localStorage.getItem(CHAVE) ?? "null"), todas)); } catch { /* rascunho estragado: começa vazio */ } }, [todas]);
  const mudar = (n: Rascunho) => { setR(n); setErro(""); try { localStorage.setItem(CHAVE, JSON.stringify(n)); } catch { /* sem armazenamento: vale até fechar */ } };

  const antes = useMemo(() => montarFormas(todas), [todas]);
  const depois = useMemo(() => montarFormas(aplicarRascunho(todas, r)), [todas, r]);
  const lida = frase.trim() ? experimentar(frase, depois) : null;
  const era = lida ? experimentar(frase, antes) : null;
  const mudou = !!lida && !!era && lida.efeitos.join("|") !== era.efeitos.join("|");
  const n = mudancas(r), busca = normalizar(filtro);
  const visiveis = aplicarRascunho(originais, r).filter((e) => !busca || [e.t, ...e.v].some((x) => normalizar(x).includes(busca)));

  const acrescentar = (e: Entrada) => {
    const texto = novo[e.t] ?? "", problema = problemaDoSinonimo(todas, r, texto);
    setRecado({ [e.t]: problema ?? "" });
    if (problema) return;
    mudar(porSinonimo(r, e, texto)); setNovo({ ...novo, [e.t]: "" });
  };
  const baixar = () => {
    try {
      const url = URL.createObjectURL(new Blob([montarArquivo(bruto, r)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = "termos.json"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (x) { setErro((x as Error).message); }
  };
  const descartar = () => { if (confirm("Descartar as mudanças deste rascunho? Não dá para desfazer.")) mudar(rascunhoVazio()); };

  return (
    <>
      <header className="topo">
        <Link className="acao" href="/">← Conversa</Link>
        <span className="espaco" />
        <span className="marca">Oficina</span>
      </header>
      <main className="pagina oficina">
        <h1>Dicionário</h1>
        <p className="sub">{originais.length} termos e {depois.length} jeitos de dizer. As mudanças ficam num rascunho neste navegador; o app só muda quando o arquivo é trocado.</p>

        <section className="caixa" aria-label="Teste">
          <label htmlFor="frase"><b>Testar uma frase</b></label>
          <input id="frase" value={frase} onChange={(e) => setFrase(e.target.value)} placeholder="Ex.: alugar apê perto do parque" />
          {lida && (
            <dl className="resumo" role="status">
              <dt>Entendeu</dt><dd>{lida.efeitos.join(" · ") || "nada"}</dd>
              {mudou && <><dt>Antes do rascunho</dt><dd>{era!.efeitos.join(" · ") || "nada"}</dd></>}
              <dt>Pelo dicionário</dt><dd>{lida.lidas.map((x) => (x.forma === normalizar(x.termo) ? x.forma : `${x.forma} → ${x.termo}`)).join(" · ") || "nada"}</dd>
              <dt>Não usou</dt><dd>{lida.sobra.join(" ") || "nada"}</dd>
            </dl>
          )}
        </section>

        <section className="caixa" aria-label="Rascunho">
          <b>{n === 0 ? "Nenhuma mudança no rascunho" : n === 1 ? "1 mudança no rascunho" : `${n} mudanças no rascunho`}</b>
          {n > 0 && <>
            <p className="sub">Baixe o arquivo, troque o <code>config/dicionario/termos.json</code>, rode <code>npm test</code> e confira o diff antes do commit.</p>
            <div className="buscas-acoes">
              <button className="acao forte" onClick={baixar}>Baixar termos.json</button>
              <button className="acao" onClick={descartar}>Descartar</button>
            </div>
          </>}
          {erro && <p role="alert">{erro}</p>}
        </section>

        <label htmlFor="filtro"><b>Procurar um termo</b></label>
        <input id="filtro" value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Ex.: varanda" />
        {GRUPOS.map(([k, nome]) => {
          const g = visiveis.filter((e) => e.k === k);
          return g.length > 0 && (
            <section key={k} aria-label={nome}>
              <h2>{nome} <small>{g.length}</small></h2>
              <ul className="buscas">
                {g.map((e) => {
                  const original = originais.find((x) => x.t === e.t)!, novos = r.mais[e.t] ?? [];
                  return (
                    <li key={e.t}>
                      <h3>{e.t}</h3>
                      <p className="sub">{efeito(e)}</p>
                      <div className="opcoes">
                        {e.v.map((v) => <button key={v} className={`opcao ${novos.includes(v) ? "nova" : ""}`} onClick={() => mudar(tirarSinonimo(r, original, v))} aria-label={`Tirar "${v}" de ${e.t}`}>{v} <span aria-hidden>×</span></button>)}
                        {(r.menos[e.t] ?? []).map((v) => <button key={v} className="opcao tirada" onClick={() => acrescentarDeVolta(original, v)} aria-label={`Devolver "${v}" a ${e.t}`}>{v} <span aria-hidden>↩</span></button>)}
                      </div>
                      <form onSubmit={(x) => { x.preventDefault(); acrescentar(original); }}>
                        <input value={novo[e.t] ?? ""} onChange={(x) => setNovo({ ...novo, [e.t]: x.target.value })} aria-label={`Novo sinônimo de ${e.t}`} placeholder="Novo sinônimo" />
                        <button className="acao" type="submit" aria-label={`Acrescentar a ${e.t}`}>Acrescentar</button>
                      </form>
                      {recado[e.t] && <p role="alert" className="sub">{recado[e.t]}</p>}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {visiveis.length === 0 && <p className="vazio">Nenhum termo com "{filtro}".</p>}
        <p className="sub">As {VIBES.length} tags de vibe entram no teste da frase, mas se editam em <code>config/vibes.json</code>.</p>
      </main>
    </>
  );

  // a palavra pode ter ido para outro termo enquanto estava fora deste
  function acrescentarDeVolta(e: Entrada, v: string) {
    const problema = problemaDoSinonimo(todas, r, v);
    setRecado({ [e.t]: problema ?? "" });
    if (!problema) mudar(porSinonimo(r, e, v));
  }
}
