// Como falar com quem anuncia um imóvel. Imóvel fictício (fonte "seed") não tem contato: o número
// gerado tem formato de celular válido do DF e poderia ser de alguém, então não vira botão.
import type { Imovel } from "./tipos";

export type Contato =
  | { tipo: "anuncio"; href: string }
  | { tipo: "whatsapp"; href: string }
  | { tipo: "nenhum" };

export function contatoDoImovel(i: Pick<Imovel, "fonte" | "url" | "whatsapp">, mensagem: string): Contato {
  if (i.fonte === "seed") return { tipo: "nenhum" };
  if (i.url) return { tipo: "anuncio", href: i.url };
  const numero = (i.whatsapp ?? "").replace(/\D/g, "");
  if (numero.length >= 12) return { tipo: "whatsapp", href: `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}` };
  return { tipo: "nenhum" };
}
