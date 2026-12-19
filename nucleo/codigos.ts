// Códigos de anúncio que chegam pelo endereço (?ids=F0001,F0002): o único dado que um link leva.
// Sem repetidos, só o formato de código, no máximo `max`.
export function codigosDoEndereco(bruto: string | string[] | undefined, max: number): string[] {
  const texto = Array.isArray(bruto) ? bruto.join(",") : bruto ?? "";
  const vistos: string[] = [];
  for (const id of texto.split(",").map((s) => s.trim())) {
    if (vistos.length >= max) break;
    if (/^[A-Za-z0-9-]{1,40}$/.test(id) && !vistos.includes(id)) vistos.push(id);
  }
  return vistos;
}

export const MAX_LISTA = 30;

// Os caminhos que se compartilham. Nada além dos códigos: nem anotação, nem busca, nem quem mandou.
export const caminhoDoImovel = (id: string) => `/imovel/${encodeURIComponent(id)}`;
export const caminhoDaLista = (ids: string[]) => `/lista?ids=${codigosDoEndereco(ids, MAX_LISTA).join(",")}`;
