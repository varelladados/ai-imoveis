// Favoritos: o que fazer com o anúncio que a pessoa guardou e que saiu do ar.
// Só regra, sem tela nem armazenamento; quem grava no aparelho é app/lib/guardado.ts.

// "titulo" fica guardado junto porque, depois que o anúncio sai da base, não há mais de onde tirar.
export interface Favorito { nota: string; em: string; titulo?: string }
export type Favoritos = Record<string, Favorito>;

// Põe o título de cada anúncio que ainda existe. Sem nada a mudar, devolve o mesmo objeto.
export function comTitulos(fav: Favoritos, itens: { id: string; titulo: string }[]): Favoritos {
  const mudam = itens.filter((i) => Object.hasOwn(fav, i.id) && fav[i.id].titulo !== i.titulo);
  return mudam.length ? { ...fav, ...Object.fromEntries(mudam.map((i) => [i.id, { ...fav[i.id], titulo: i.titulo }])) } : fav;
}

// Os que a base disse que não existem mais e a pessoa ainda não tirou, na ordem em que ela guardou.
export const foraDoAr = (fav: Favoritos, ausentes: string[]): { id: string; titulo: string; nota: string }[] =>
  Object.entries(fav).filter(([id]) => ausentes.includes(id)).map(([id, f]) => ({ id, titulo: f.titulo || `Anúncio ${id}`, nota: f.nota ?? "" }));
