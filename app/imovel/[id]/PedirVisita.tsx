"use client";
// Pedido de visita. Nada é enviado daqui: o botão abre o WhatsApp com o texto pronto, e a pessoa envia.
import { useEffect, useState } from "react";
import { DIAS, mensagemDeVisita, PERIODOS, resumoParaVisita } from "@/nucleo/visita";
import type { Imovel } from "@/nucleo/tipos";
import { guardado } from "../../lib/guardado";

export function PedirVisita({ anuncio, imovel, whatsapp }: { anuncio: string; imovel: Pick<Imovel, "intencao" | "tipo">; whatsapp: string }) {
  const { intencao, tipo } = imovel;
  const [marcados, setMarcados] = useState<string[]>([]);
  const [resumo, setResumo] = useState("");
  const [contar, setContar] = useState(true);
  useEffect(() => { try { setResumo(resumoParaVisita(guardado.perfil(), { intencao, tipo })); } catch { /* ficha estragada: segue sem resumo */ } }, [intencao, tipo]);
  const texto = mensagemDeVisita(anuncio, marcados, marcados, contar ? resumo : "");
  const grupo = (nome: string, opcoes: string[]) => (
    <div className="opcoes" role="group" aria-label={nome}>
      {opcoes.map((o) => (
        <button key={o} type="button" className="opcao" aria-pressed={marcados.includes(o)}
          onClick={() => setMarcados(marcados.includes(o) ? marcados.filter((x) => x !== o) : [...marcados, o])}>{o}</button>
      ))}
    </div>
  );
  return (
    <details className="visita">
      <summary className="botao claro">Pedir uma visita</summary>
      <p><b>Quando você pode?</b></p>
      {grupo("Dias", DIAS)}
      {grupo("Períodos", PERIODOS)}
      {resumo && <label><input type="checkbox" checked={contar} onChange={(e) => setContar(e.target.checked)} /> Contar o que procuro (sem o orçamento)</label>}
      <p className="sub">A mensagem vai assim, e você ainda pode mudar no WhatsApp:</p>
      <blockquote>{texto}</blockquote>
      <a className="botao" href={`${whatsapp}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer">Abrir no WhatsApp</a>
    </details>
  );
}
