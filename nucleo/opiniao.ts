// "Quanto vale meu imóvel?": opinião de mercado por comparáveis. Determinístico, sem IA.
// Plano de oportunidades do trem imoveis (S03). A regra que não se quebra aqui: com menos de
// MIN_COMPARAVEIS imóveis parecidos, a resposta é "não sei", nunca um chute.
// Não é laudo de avaliação (NBR 14.653): é a faixa de preço pedido de imóveis parecidos.
import type { Imovel, TipoImovel } from "./tipos";
import { perfilVazio } from "./tipos";
import { interpretarPorRegras } from "./interpretador/regras";
import { aplicarOps } from "./perfil/ops";

export const MIN_COMPARAVEIS = 3;
export const MAX_MOSTRADOS = 5;
// área parecida: de 70% a 140% da área do imóvel
const AREA_MIN = 0.7, AREA_MAX = 1.4;
// a faixa nunca fica mais estreita que 8% para cada lado da mediana
const LARGURA_MINIMA = 0.08;

export interface FichaOpiniao {
  tipo: TipoImovel | null;
  bairro: string | null;
  area: number | null;
  quartos: number | null;
}

// sem o código do imóvel: com anúncio real, ele levaria ao anúncio e ao proprietário
export interface Comparavel {
  tipo: TipoImovel; bairro: string; area: number; quartos: number | null; preco: number; m2: number;
}

export type Opiniao =
  | { ok: true; ficha: FichaOpiniao; min: number; max: number; meio: number; m2Min: number; m2Max: number; m2Meio: number;
      usados: number; comparaveis: Comparavel[] }
  | { ok: false; ficha: FichaOpiniao; motivo: "falta_dado" | "poucos_comparaveis"; faltam: (keyof FichaOpiniao)[]; achados: number };

const TIPOS: TipoImovel[] = ["apartamento", "casa", "kitnet", "cobertura", "lote", "sala_comercial"];

// Texto livre do proprietário -> ficha. Usa o mesmo interpretador da busca; o que ele não entende
// fica vazio e a tela pergunta.
export function lerDescricao(texto: string): FichaOpiniao {
  const r = interpretarPorRegras(texto, { perfil: perfilVazio(), memorias: [], aguardando: [] });
  const p = aplicarOps(perfilVazio(), r.ops);
  return {
    tipo: p.tipo[0] ?? null,
    bairro: p.localizacao.bairros[0] ?? p.localizacao.regioes[0] ?? null,
    area: p.porte.area_min ?? p.porte.area_max ?? null,
    quartos: p.porte.quartos_min || null,
  };
}

// Valida o que chega da tela: só aceita valores de verdade.
export function fichaValida(f: Partial<FichaOpiniao>): FichaOpiniao {
  const n = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v) : null);
  return {
    tipo: TIPOS.includes(f.tipo as TipoImovel) ? (f.tipo as TipoImovel) : null,
    bairro: typeof f.bairro === "string" && f.bairro.trim() ? f.bairro.trim().slice(0, 60) : null,
    area: n(f.area, 15, 5000),
    quartos: n(f.quartos, 0, 9),
  };
}

const quantil = (ord: number[], q: number) => {
  const pos = (ord.length - 1) * q, i = Math.floor(pos), r = pos - i;
  return ord[i + 1] === undefined ? ord[i] : ord[i] + (ord[i + 1] - ord[i]) * r;
};
const arredonda = (v: number) => (v >= 1e6 ? Math.round(v / 10000) * 10000 : Math.round(v / 1000) * 1000);

type ComArea = Imovel & { area: number };
export function comparaveisDe(imoveis: Imovel[], f: FichaOpiniao): ComArea[] {
  if (!f.tipo || !f.bairro || !f.area) return [];
  return imoveis.filter((i): i is ComArea =>
    i.intencao === "comprar" && i.tipo === f.tipo && i.bairro === f.bairro && i.area != null && i.area > 0 && i.preco > 0 &&
    i.area >= f.area! * AREA_MIN && i.area <= f.area! * AREA_MAX &&
    (f.quartos == null || f.tipo === "lote" || f.tipo === "sala_comercial" || (i.quartos != null && Math.abs(i.quartos - f.quartos) <= 1)));
}

export function opinar(imoveis: Imovel[], ficha: FichaOpiniao): Opiniao {
  const faltam = (["tipo", "bairro", "area"] as const).filter((k) => !ficha[k]);
  if (faltam.length) return { ok: false, ficha, motivo: "falta_dado", faltam: [...faltam], achados: 0 };
  const comps = comparaveisDe(imoveis, ficha);
  if (comps.length < MIN_COMPARAVEIS) return { ok: false, ficha, motivo: "poucos_comparaveis", faltam: [], achados: comps.length };
  const m2 = comps.map((i) => i.preco / i.area).sort((a, b) => a - b);
  const meio = quantil(m2, 0.5);
  const lo = Math.min(quantil(m2, 0.25), meio * (1 - LARGURA_MINIMA));
  const hi = Math.max(quantil(m2, 0.75), meio * (1 + LARGURA_MINIMA));
  const area = ficha.area!;
  // os mostrados: os mais parecidos em área
  const mostrados = [...comps].sort((a, b) => Math.abs(a.area - area) - Math.abs(b.area - area)).slice(0, MAX_MOSTRADOS)
    .map((i) => ({ tipo: i.tipo, bairro: i.bairro, area: i.area, quartos: i.quartos, preco: i.preco, m2: Math.round(i.preco / i.area) }));
  return {
    ok: true, ficha,
    min: arredonda(lo * area), max: arredonda(hi * area), meio: arredonda(meio * area),
    m2Min: Math.round(lo), m2Max: Math.round(hi), m2Meio: Math.round(meio),
    usados: comps.length, comparaveis: mostrados,
  };
}

// Bairros com venda na fonte, para a lista da tela.
export const bairrosComVenda = (imoveis: Imovel[]) =>
  [...new Set(imoveis.filter((i) => i.intencao === "comprar").map((i) => i.bairro))].sort((a, b) => a.localeCompare(b, "pt-BR"));
