"use client";
import type { ImovelResumo } from "@/nucleo/tipos";
import { Cartao, useFavoritos } from "../lib/Cartao";
import { guardado } from "../lib/guardado";

// A lista que alguém mandou: dá para guardar um a um ou todos de uma vez nos favoritos deste aparelho.
export function Lista({ itens }: { itens: ImovelResumo[] }) {
  const { fav, alternar } = useFavoritos();
  const faltam = itens.filter((i) => !fav[i.id]);
  const guardarTodos = () => {
    const agora = new Date().toISOString();
    const n = { ...guardado.favoritos() };
    for (const i of faltam) n[i.id] = { nota: "", em: agora, titulo: i.titulo };
    guardado.salvarFavoritos(n);
    location.href = "/favoritos";
  };
  return (
    <>
      <div className="cartoes lista">
        {itens.map((i) => <Cartao key={i.id} i={i} favorito={!!fav[i.id]} aoFavoritar={alternar} />)}
      </div>
      {faltam.length > 0
        ? <button type="button" className="botao" style={{ marginTop: 16 }} onClick={guardarTodos}>Guardar {faltam.length === 1 ? "este" : `os ${faltam.length}`} nos meus favoritos</button>
        : <p className="sub" style={{ marginTop: 16 }}>Todos já estão nos seus favoritos.</p>}
    </>
  );
}
