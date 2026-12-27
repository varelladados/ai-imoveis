// Histórico de conversas: as buscas que a pessoa deixou para trás e pode retomar.
// Só regra, sem tela nem armazenamento; quem grava no aparelho é app/lib/guardado.ts.
import { NOME_TIPO, brl, menosOnde } from "./texto";
import { perfilSchema, type Bloco, type EstadoConversa, type PerfilDeBusca } from "./tipos";

export interface Fala { de: "eu" | "app"; texto?: string; bloco?: Bloco }
export interface ConversaGuardada {
  em: string; // quando foi guardada (ISO); também é o que a identifica
  perfil: PerfilDeBusca;
  estado: EstadoConversa;
  falas: Fala[];
  mudouNosFiltros: boolean; // a ficha mudou nos resultados e a conversa ainda não soube
}

export const MAX_CONVERSAS = 20;
export const MAX_FALAS = 80;

// Só vale guardar o que a pessoa começou de fato: disse algo e a ficha ficou com algo.
export function valeGuardar(perfil: PerfilDeBusca, falas: Fala[]): boolean {
  return falas.some((f) => f.de === "eu") && (tituloDaBusca(perfil) !== SEM_TITULO || detalheDaBusca(perfil) !== "");
}

// Põe na frente, sem repetir, e fica com as mais recentes.
export function guardarConversa(lista: ConversaGuardada[], nova: ConversaGuardada): ConversaGuardada[] {
  if (!valeGuardar(nova.perfil, nova.falas)) return lista;
  return [{ ...nova, falas: nova.falas.slice(-MAX_FALAS) }, ...lista.filter((c) => c.em !== nova.em)].slice(0, MAX_CONVERSAS);
}

// O que veio do aparelho pode estar estragado ou ser de uma versão antiga: fica só o que dá para retomar.
export function lerHistorico(bruto: unknown): ConversaGuardada[] {
  if (!Array.isArray(bruto)) return [];
  return bruto.filter((c): c is ConversaGuardada =>
    !!c && typeof c.em === "string" && !Number.isNaN(Date.parse(c.em)) && perfilSchema.safeParse(c.perfil).success
    && Array.isArray(c.falas) && c.falas.length > 0 && !!c.estado && typeof c.estado.no === "string" && Array.isArray(c.estado.refinoPerguntados));
}

const SEM_TITULO = "Imóvel";
export function tituloDaBusca(p: PerfilDeBusca): string {
  const tipo = p.tipo.map((t) => NOME_TIPO[t]).join(" ou ") || SEM_TITULO;
  const nome = tipo[0].toUpperCase() + tipo.slice(1);
  return p.intencao ? `${nome} para ${p.intencao}` : nome;
}

// Só o que a pessoa já respondeu; o que falta não aparece.
export function detalheDaBusca(p: PerfilDeBusca): string {
  const l = p.localizacao, o = p.orcamento, q = p.porte.quartos_min;
  const onde = [...l.regioes, ...l.bairros, ...l.quadras, ...l.referencias.map((r) => `perto do ${r.texto}`)];
  return [
    [onde.length ? onde.join(", ") : l.qualquer ? "qualquer região" : "", menosOnde(l.fora)].filter(Boolean).join(", "),
    o.max != null ? `até ${brl(o.max)}` : o.sem_teto ? "sem teto" : "",
    q ? `${q} quarto${q > 1 ? "s" : ""} ou mais` : "",
  ].filter(Boolean).join(" · ");
}
