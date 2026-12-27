// Texto livre do anunciante -> tags propostas. Opção recomendada, aplicada em 2026-12-27: ele escreve, o app propõe e ele
// confirma. Aqui só se propõe: nada é gravado nem mostrado a quem procura sem a confirmação dele.
import bruto from "../config/tags-anunciante.json";
import { normalizar } from "./texto";
import { PREFIXO_VIBE, VIBES } from "./vibes";

export interface TagProposta { chave: string; rotulo: string; trecho: string } // trecho = a expressão que motivou

const TAGS = [...VIBES, ...bruto.tags].map((x) => ({
  chave: PREFIXO_VIBE + x.id,
  rotulo: x.t,
  // a forma mais longa primeiro, para o trecho mostrado ser o mais completo
  formas: [x.t, ...x.v].sort((a, b) => b.length - a.length).map((f) => ({ f, re: new RegExp(`\\b${normalizar(f)}\\b`, "g") })),
}));
// "não é um prédio silencioso", "sem área de lazer", "pouca claridade";
// outro "e" encerra a negação ("sem barulho e arejado" é arejado), menos o logo depois do "não", que é o verbo "é"
const NEGA = /\b(?:(?:nao|nem|nunca)(?:\s+e)?(?:\s+(?!e\s)\S+){0,5}|(?:sem|nada|pouc[oa]|falta)(?:\s+(?!e\s)\S+){0,2})\s+$/;

export function proporTags(texto: string): TagProposta[] {
  const partes = texto.split(/[.,;:!?\n]|\b(?:mas|porém)\b/i).map(normalizar);
  const afirmado = (re: RegExp) => partes.some((p) => [...p.matchAll(re)].some((m) => !NEGA.test(p.slice(0, m.index))));
  return TAGS.flatMap(({ chave, rotulo, formas }) => {
    const achada = formas.find(({ re }) => afirmado(re));
    return achada ? [{ chave, rotulo, trecho: achada.f }] : [];
  });
}
