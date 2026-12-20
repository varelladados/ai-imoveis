"use client";
// O microfone da conversa. Quem ouve é o navegador (Web Speech API): o app só recebe o texto, que
// fica no campo para a pessoa conferir. Nunca envia sozinho. Navegador sem a API não mostra o botão.
import { useCallback, useEffect, useRef, useState } from "react";
import { erroDaVoz, juntarFala } from "@/nucleo/voz";
import { guardado } from "./guardado";

interface Reconhecimento {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
const classe = (): (new () => Reconhecimento) | undefined => {
  const w = window as unknown as Record<string, new () => Reconhecimento>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export function useDitado(texto: string, setTexto: (t: string) => void) {
  const [tem, setTem] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const [avisar, setAvisar] = useState(false);
  const [erro, setErro] = useState("");
  const rec = useRef<Reconhecimento | null>(null);

  // solta o reconhecimento em curso: o que ele ainda disser não vale mais
  const cancelar = useCallback(() => {
    const r = rec.current;
    rec.current = null; setOuvindo(false);
    if (r) { r.onresult = r.onerror = r.onend = null; r.abort(); }
  }, []);
  useEffect(() => { setTem(!!classe()); return cancelar; }, [cancelar]);

  const ouvir = () => {
    const C = classe();
    if (!C) return;
    cancelar(); setErro("");
    const antes = texto, r = new C();
    r.lang = "pt-BR"; r.interimResults = true; r.continuous = false;
    r.onresult = (e) => setTexto(juntarFala(antes, Array.from(e.results).map((x) => x[0].transcript).join(" ")));
    r.onerror = (e) => setErro(erroDaVoz(e.error) ?? "");
    r.onend = () => { rec.current = null; setOuvindo(false); };
    try { r.start(); rec.current = r; setOuvindo(true); } catch { setErro(erroDaVoz("") ?? ""); }
  };

  return {
    tem, ouvindo, avisar, erro, cancelar,
    tocar() { if (ouvindo) rec.current?.stop(); else if (!guardado.vozAceita()) setAvisar(true); else ouvir(); },
    aceitar() { guardado.aceitarVoz(); setAvisar(false); ouvir(); },
    recusar() { setAvisar(false); },
  };
}

export function AvisoDeVoz({ d }: { d: ReturnType<typeof useDitado> }) {
  if (d.avisar) return (
    <div className="voz-aviso" role="region" aria-label="Antes de ditar">
      <p>Quem transforma a voz em texto é o seu navegador, e ele pode mandar o áudio para a empresa que o faz. O AÍ! não recebe nem guarda o áudio: só o texto, e só quando você enviar.</p>
      <div className="opcoes">
        <button type="button" className="opcao" onClick={d.aceitar}>Ditar</button>
        <button type="button" className="opcao" onClick={d.recusar}>Agora não</button>
      </div>
    </div>
  );
  if (d.erro) return <p className="voz-aviso" role="alert">{d.erro}</p>;
  return null;
}

export function Microfone({ d, ocupado }: { d: ReturnType<typeof useDitado>; ocupado: boolean }) {
  if (!d.tem) return null;
  return (
    <button type="button" className="microfone" aria-pressed={d.ouvindo} aria-label={d.ouvindo ? "Parar de ditar" : "Ditar a mensagem"} disabled={ocupado} onClick={d.tocar}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
    </button>
  );
}
