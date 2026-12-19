"use client";
// Compartilhar um link: usa o menu de compartilhar do celular quando existe; senão, copia.
// O link é montado aqui com o endereço do site e o caminho recebido (só códigos de anúncio).
import { useState } from "react";

export function Compartilhar({ caminho, titulo, rotulo = "Compartilhar" }: { caminho: string; titulo: string; rotulo?: string }) {
  const [estado, setEstado] = useState<"" | "copiado" | "mostrar">("");
  const url = typeof window === "undefined" ? caminho : new URL(caminho, window.location.origin).toString();

  const compartilhar = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: titulo, url }); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; } // a pessoa fechou o menu
    }
    try { await navigator.clipboard.writeText(url); setEstado("copiado"); }
    catch { setEstado("mostrar"); } // sem área de transferência: mostra o link para copiar à mão
  };

  return (
    <div className="compartilhar">
      <button type="button" className="botao claro" onClick={compartilhar}>{rotulo}</button>
      {estado === "copiado" && <p className="sub" role="status">Link copiado.</p>}
      {estado === "mostrar" && <input className="nota-fav" readOnly value={url} aria-label="Link para copiar" onFocus={(e) => e.currentTarget.select()} />}
    </div>
  );
}
