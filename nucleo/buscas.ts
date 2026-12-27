// Buscas salvas: a pessoa guarda uma busca e, na volta, vê o que mudou desde a última vez.
// Só regra, sem tela nem armazenamento; quem grava no aparelho é app/lib/guardado.ts.
// Não há aviso com o app fechado: e-mail e push dependem de conta (MVP 2).
import { detalheDaBusca } from "./historico";
import { brl, rotuloAtributo } from "./texto";
import { perfilSchema, type ImovelResumo, type PerfilDeBusca } from "./tipos";

export interface BuscaSalva {
  em: string; // quando foi salva (ISO); também é o que a identifica
  vista: string; // a última vez que a pessoa disse "já vi"
  perfil: PerfilDeBusca;
  vistos: Record<string, number>; // código do anúncio -> preço anunciado naquele dia
}
export interface Novidades {
  novos: ImovelResumo[];
  baixaram: { imovel: ImovelResumo; era: number }[];
  subiram: { imovel: ImovelResumo; era: number }[];
  sairam: string[]; // não existem mais na base
  fora: string[]; // ainda existem, mas não atendem mais a esta busca
}

export const MAX_BUSCAS = 10;

// O que define a busca; de onde veio cada campo e o que ficou por esclarecer não a tornam outra.
// "fora" sai do espalhamento para a ficha antiga, que não tem o campo, dar a mesma chave da nova.
const listas = ({ localizacao: { fora = [], ...l } }: PerfilDeBusca) =>
  ({ ...l, regioes: [...l.regioes].sort(), bairros: [...l.bairros].sort(), quadras: [...l.quadras].sort(), fora: [...fora].sort() });
const chave = (p: PerfilDeBusca) => JSON.stringify([
  p.intencao, [...p.tipo].sort(), listas(p), p.orcamento, p.porte,
  p.atributos.map((a) => [a.chave, a.valor, a.peso]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
]);
export const mesmaBusca = (a: PerfilDeBusca, b: PerfilDeBusca) => chave(a) === chave(b);

export const retrato = (itens: ImovelResumo[]): Record<string, number> => Object.fromEntries(itens.map((i) => [i.id, i.valor]));

// null = não coube. Busca que a pessoa salvou nunca some para dar lugar a outra.
export function salvarBusca(lista: BuscaSalva[], perfil: PerfilDeBusca, itens: ImovelResumo[], agora: string): BuscaSalva[] | null {
  if (lista.some((b) => mesmaBusca(b.perfil, perfil))) return lista;
  if (lista.length >= MAX_BUSCAS) return null;
  return [{ em: agora, vista: agora, perfil, vistos: retrato(itens) }, ...lista];
}

export function marcarVista(lista: BuscaSalva[], em: string, itens: ImovelResumo[], agora: string): BuscaSalva[] {
  return lista.map((b) => (b.em === em ? { ...b, vista: agora, vistos: retrato(itens) } : b));
}

// Quem estava no retrato e não veio agora; a tela pergunta à base se ainda existem.
export const sumidos = (b: BuscaSalva, itens: ImovelResumo[]): string[] => {
  const agora = new Set(itens.map((i) => i.id));
  return Object.keys(b.vistos).filter((id) => !agora.has(id));
};

export function novidades(b: BuscaSalva, itens: ImovelResumo[], ausentes: string[]): Novidades {
  const n: Novidades = { novos: [], baixaram: [], subiram: [], sairam: [], fora: [] };
  for (const imovel of itens) {
    const era = Object.hasOwn(b.vistos, imovel.id) ? b.vistos[imovel.id] : undefined;
    if (era === undefined) n.novos.push(imovel);
    else if (imovel.valor < era) n.baixaram.push({ imovel, era });
    else if (imovel.valor > era) n.subiram.push({ imovel, era });
  }
  for (const id of sumidos(b, itens)) (ausentes.includes(id) ? n.sairam : n.fora).push(id);
  return n;
}

export function resumoDasNovidades(n: Novidades): string {
  const f = (k: number, um: string, varios: string) => (k === 0 ? "" : k === 1 ? `1 ${um}` : `${k} ${varios}`);
  return [
    f(n.novos.length, "novo", "novos"),
    f(n.baixaram.length, "baixou de preço", "baixaram de preço"),
    f(n.subiram.length, "subiu de preço", "subiram de preço"),
    f(n.sairam.length, "saiu do ar", "saíram do ar"),
    f(n.fora.length, "não atende mais à busca", "não atendem mais à busca"),
  ].filter(Boolean).join(" · ");
}

// Como a do histórico, mais o que distingue duas buscas parecidas.
export function detalheDaSalva(p: PerfilDeBusca): string {
  const t = p.porte;
  return [
    detalheDaBusca(p),
    p.orcamento.min != null ? `a partir de ${brl(p.orcamento.min)}` : "",
    t.suites_min ? `${t.suites_min}+ suítes` : "",
    t.vagas_min ? `${t.vagas_min}+ vagas` : "",
    t.area_min ? `${t.area_min}+ m²` : "",
    t.area_max ? `até ${t.area_max} m²` : "",
    ...p.atributos.map((a) => { const r = rotuloAtributo(a.chave, a.valor); return a.peso === "excluir" ? `sem ${r}` : a.peso === "desejavel" ? `${r} (seria bom)` : r; }),
  ].filter(Boolean).join(" · ");
}

// O que veio do aparelho pode estar estragado: fica só o que dá para comparar.
export function lerBuscas(bruto: unknown): BuscaSalva[] {
  if (!Array.isArray(bruto)) return [];
  const data = (x: unknown) => typeof x === "string" && !Number.isNaN(Date.parse(x));
  return bruto.filter((b): b is BuscaSalva =>
    !!b && data(b.em) && data(b.vista) && perfilSchema.safeParse(b.perfil).success
    && !!b.vistos && typeof b.vistos === "object" && !Array.isArray(b.vistos) && Object.values(b.vistos).every((v) => typeof v === "number")).slice(0, MAX_BUSCAS);
}
