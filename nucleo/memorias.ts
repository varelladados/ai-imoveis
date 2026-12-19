// O que o app aprendeu com a pessoa: o sentido que ela deu a um termo ambíguo ("perto do metrô" = 800 m).
// Só regra, sem tela nem armazenamento; quem grava no aparelho é app/lib/guardado.ts.
import { normalizar } from "./texto";
import { memoriaSchema, type Memoria } from "./tipos";

export const MAX_MEMORIAS = 100; // o mesmo teto que a rota da conversa aceita

// O que veio do aparelho pode estar estragado ou ser de uma versão antiga. Uma memória ruim faria a
// rota recusar toda mensagem, então ela fica de fora.
export function lerMemorias(bruto: unknown): Memoria[] {
  if (!Array.isArray(bruto)) return [];
  return bruto.flatMap((m) => { const r = memoriaSchema.safeParse(m); return r.success ? [r.data as Memoria] : []; }).slice(-MAX_MEMORIAS);
}

const mesmo = (a: string, b: string) => normalizar(a) === normalizar(b);

// A resposta nova vale no lugar da antiga do mesmo termo.
export function aprender(lista: Memoria[], novas: Memoria[]): Memoria[] {
  return [...lista.filter((m) => !novas.some((n) => mesmo(n.termo, m.termo))), ...novas].slice(-MAX_MEMORIAS);
}

export const esquecer = (lista: Memoria[], termo: string): Memoria[] => lista.filter((m) => !mesmo(m.termo, termo));

const ORIGEM: Record<Memoria["origem"], string> = {
  aprendida: "Você escolheu isso numa conversa.",
  manual: "Definido pela equipe do AÍ!.",
  seed: "Já veio com o app.",
};
export const origemDaMemoria = (m: Memoria): string => ORIGEM[m.origem];

// começo do aviso que a conversa dá quando usa uma memória
export const USEI_MEMORIA = "Usei o que você me disse antes";
