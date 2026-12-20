// Vibe: o jeito de falar de quem procura ("lugar para receber os amigos") ligado ao que o anúncio
// informa (churrasqueira, varanda gourmet). As tags são deduzidas na hora, nunca gravadas no imóvel,
// e cada uma diz por quê. Sinônimos e sinais moram em config/vibes.json.
import bruto from "../config/vibes.json";
import type { Imovel, ValorAtributo } from "./tipos";
import { rotuloAtributo } from "./texto";

export interface Sinal { attr?: string; campo?: "quartos" | "area"; val?: ValorAtributo[]; min?: number; max?: number }
export interface Vibe { id: string; t: string; v: string[]; minimo: number; sinais: Sinal[] }

export const VIBES = bruto.vibes as Vibe[];
// na ficha de busca, a vibe é um atributo com este prefixo: usa os mesmos pesos, chips e filtros
export const PREFIXO_VIBE = "vibe_";
export const ehVibe = (chave: string) => chave.startsWith(PREFIXO_VIBE);
const POR_CHAVE = new Map(VIBES.map((v) => [PREFIXO_VIBE + v.id, v]));

function valorDo(i: Imovel, s: Sinal): ValorAtributo | undefined {
  return s.campo ? i[s.campo] ?? undefined : i.atributos[s.attr!];
}

// true = vale; false = não vale; null = o anúncio não informa
function vale(i: Imovel, s: Sinal): boolean | null {
  const v = valorDo(i, s);
  if (v === undefined) return null;
  if (s.val) return s.val.includes(v);
  return Number(v) >= (s.min ?? -Infinity) && Number(v) <= (s.max ?? Infinity);
}

function porque(i: Imovel, s: Sinal): string {
  const v = valorDo(i, s)!;
  if (s.campo === "quartos") return `${v} quartos`;
  if (s.campo === "area") return `${v} m²`;
  if (s.attr === "metro_m") return `a ${v} m do metrô`;
  return rotuloAtributo(s.attr!, v);
}

export function atendeVibe(i: Imovel, chave: string): boolean | null {
  const vibe = POR_CHAVE.get(chave);
  if (!vibe) return null;
  const r = vibe.sinais.map((s) => vale(i, s));
  const sim = r.filter((x) => x === true).length;
  if (sim >= vibe.minimo) return true;
  return sim + r.filter((x) => x === null).length >= vibe.minimo ? null : false;
}

export const motivosDaVibe = (i: Imovel, chave: string): string[] =>
  (POR_CHAVE.get(chave)?.sinais ?? []).filter((s) => vale(i, s) === true).map((s) => porque(i, s));

export interface TagDoImovel { chave: string; rotulo: string; motivos: string[] }

export const tagsDoImovel = (i: Imovel): TagDoImovel[] =>
  [...POR_CHAVE].filter(([chave]) => atendeVibe(i, chave) === true).map(([chave, v]) => ({ chave, rotulo: v.t, motivos: motivosDaVibe(i, chave) }));
