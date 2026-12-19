// A ficha do imóvel em texto, para a pessoa colar na IA que quiser.
// Só entram campos escolhidos um a um. Ficam de fora anunciante, telefone, link, código do anúncio,
// endereço e a descrição: texto livre pode trazer nome ou número de alguém. Atributo que o app não
// conhece também não entra, pelo mesmo motivo.
import { comparar } from "./comparar";
import { ROTULOS } from "./texto";
import type { Imovel } from "./tipos";

const conhecido = (chave: string) => Object.hasOwn(ROTULOS, chave) || chave === "andar" || chave === "metro_m";

export function fichaParaIA(i: Imovel): string {
  const atributos = Object.fromEntries(Object.entries(i.atributos).filter(([k]) => conhecido(k)));
  const { linhas } = comparar([{ ...i, atributos }]);
  return [
    "Ficha de um imóvel anunciado em Brasília/DF.",
    ...(i.fonte === "seed" ? ["Imóvel fictício, criado para demonstração."] : []),
    "",
    `- Bairro: ${i.bairro}${i.regiao !== i.bairro ? ` (${i.regiao})` : ""}`,
    ...linhas.map((l) => `- ${l.rotulo}: ${l.valores[0]}`),
    "",
    "O que não está na lista, o anúncio não informa: não suponha.",
  ].join("\n");
}
