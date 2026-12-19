"use client";
// Copia a ficha em texto (nucleo/ficha.ts). Nada é enviado: quem cola, e onde, é a pessoa.
import { useState } from "react";

export function CopiarFicha({ texto }: { texto: string }) {
  const [estado, setEstado] = useState<"" | "copiado" | "mostrar">("");
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setEstado("copiado"); }
    catch { setEstado("mostrar"); } // sem área de transferência: mostra o texto para copiar à mão
  };
  return (
    <div className="compartilhar">
      <button type="button" className="botao claro" onClick={copiar}>Copiar a ficha para uma IA</button>
      {estado === "copiado" && <p className="sub" role="status">Ficha copiada, sem endereço nem contato. Cole na IA que você usa.</p>}
      {estado === "mostrar" && <textarea className="nota-fav" readOnly rows={8} value={texto} aria-label="Ficha para copiar" onFocus={(e) => e.currentTarget.select()} />}
    </div>
  );
}
