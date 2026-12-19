"use client";
// O que o MVP 1 guarda no aparelho: a conversa, as buscas anteriores, a ficha, as memórias e os favoritos.
// No MVP 2 isto vai para o banco, por usuário.
import { guardarConversa, lerHistorico, MAX_FALAS, type ConversaGuardada, type Fala } from "@/nucleo/historico";
import { lerMemorias } from "@/nucleo/memorias";
import type { EstadoConversa, Memoria, PerfilDeBusca } from "@/nucleo/tipos";

export type { Fala };
export interface Favorito { nota: string; em: string }

const ler = <T,>(chave: string, padrao: T): T => {
  try { const v = localStorage.getItem(chave); return v ? (JSON.parse(v) as T) : padrao; } catch { return padrao; }
};
const gravar = (chave: string, valor: unknown): boolean => { try { localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch { return false; /* sem armazenamento: segue sem guardar */ } };
// sem espaço no aparelho: tira as buscas mais antigas até caber
const gravarHistorico = (lista: ConversaGuardada[]) => { let l = lista; while (!gravar("ai.historico", l) && l.length) l = l.slice(0, -1); };

export const guardado = {
  perfil: () => ler<PerfilDeBusca | null>("ai.perfil", null),
  estado: () => ler<EstadoConversa | null>("ai.estado", null),
  falas: () => ler<Fala[]>("ai.falas", []),
  memorias: (): Memoria[] => lerMemorias(ler<unknown>("ai.memorias", [])),
  favoritos: () => ler<Record<string, Favorito>>("ai.favoritos", {}),
  mudouNosFiltros: () => ler<boolean>("ai.sync", false),
  salvarConversa(perfil: PerfilDeBusca, estado: EstadoConversa, falas: Fala[]) { gravar("ai.perfil", perfil); gravar("ai.estado", estado); gravar("ai.falas", falas.slice(-MAX_FALAS)); },
  salvarPerfil(perfil: PerfilDeBusca, mudouNosFiltros: boolean) { gravar("ai.perfil", perfil); gravar("ai.sync", mudouNosFiltros); },
  limparSync() { gravar("ai.sync", false); },
  salvarMemorias(m: Memoria[]) { gravar("ai.memorias", m); },
  salvarFavoritos(f: Record<string, Favorito>) { gravar("ai.favoritos", f); },
  historico: (): ConversaGuardada[] => lerHistorico(ler<unknown>("ai.historico", [])),
  // guarda a conversa de agora entre as anteriores; quem chama troca ou apaga a de agora em seguida
  arquivarConversa(anteriores: ConversaGuardada[] = guardado.historico()): void {
    const perfil = guardado.perfil(), estado = guardado.estado();
    const lista = perfil && estado
      ? guardarConversa(anteriores, { em: new Date().toISOString(), perfil, estado, falas: guardado.falas(), mudouNosFiltros: guardado.mudouNosFiltros() })
      : anteriores;
    gravarHistorico(lista);
  },
  retomarConversa(em: string): void {
    const lista = guardado.historico(), c = lista.find((x) => x.em === em);
    if (!c) return;
    guardado.arquivarConversa(lista.filter((x) => x !== c));
    guardado.salvarConversa(c.perfil, c.estado, c.falas);
    gravar("ai.sync", !!c.mudouNosFiltros);
  },
  apagarDoHistorico(em: string): ConversaGuardada[] { const l = guardado.historico().filter((c) => c.em !== em); gravarHistorico(l); return l; },
  apagarConversa() { for (const k of ["ai.perfil", "ai.estado", "ai.falas", "ai.sync"]) try { localStorage.removeItem(k); } catch {} },
  apagarTudo() { for (const k of ["ai.perfil", "ai.estado", "ai.falas", "ai.sync", "ai.memorias", "ai.favoritos", "ai.historico"]) try { localStorage.removeItem(k); } catch {} },
};
