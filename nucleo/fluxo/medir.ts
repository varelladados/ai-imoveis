// Medição da pergunta de refino: quantas perguntas a conversa faz e quantos imóveis sobram.
// Simula pessoas, com sorteio fixo, sobre o motor de verdade. Cada pessoa tem em mente um imóvel da
// lista e só se importa com parte dos atributos; responde "Tem que ter" ou "Prefiro sem" conforme esse
// imóvel, e "Tanto faz" no que não liga ou no que o anúncio dele não informa.
// É simulação: compara fórmulas entre si, não diz como gente de verdade responde.
import { filtrar } from "../aderencia";
import type { PropertySource } from "../fontes";
import { interpretadorRegras } from "../interpretador/regras";
import { estadoInicial, perfilVazio, type Escolha, type Imovel, type PerfilDeBusca } from "../tipos";
import { conversar, templateDe, type EscolherPergunta } from "./motor";

export interface Medida { buscas: number; perguntas: number; sobram: number; inuteis: number; perdeu: number }

// sorteio fixo (mulberry32): a mesma semente dá sempre a mesma pessoa
export function sorteio(semente: number) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const numero = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

export function buscasLargas(base: Imovel[]): PerfilDeBusca[] {
  const r: PerfilDeBusca[] = [];
  for (const intencao of ["alugar", "comprar"] as const) for (const tipo of ["apartamento", "casa", "kitnet", "cobertura"] as const) for (const quartos of [0, 2, 3]) {
    const p = perfilVazio();
    p.intencao = intencao; p.tipo = [tipo]; p.localizacao.qualquer = true; p.orcamento.sem_teto = true; p.porte.quartos_min = quartos;
    if (filtrar(base, p).length > 15) r.push(p); // abaixo disso o motor não pergunta
  }
  return r;
}

// `liga`: chance de a pessoa se importar com um atributo preferido do template e com os outros
export async function medir(base: Imovel[], escolherPergunta: EscolherPergunta | undefined, liga: { preferido: number; outro: number }, sementes = [1, 2]): Promise<Medida> {
  const fonte = { buscar: async (p: PerfilDeBusca) => filtrar(base, p) } as PropertySource;
  const m: Medida = { buscas: 0, perguntas: 0, sobram: 0, inuteis: 0, perdeu: 0 };
  for (const inicial of buscasLargas(base)) {
    const preferidos = templateDe(inicial)!.refino;
    for (const alvo of filtrar(base, inicial)) for (const s of sementes) {
      let perfil = inicial, estado = { ...estadoInicial(), previaConfirmada: true }, escolha: Escolha = {};
      for (let k = 0; k < 40; k++) {
        const r = await conversar({ escolha, perfil, estado, memorias: [] }, { fonte, interpretador: interpretadorRegras, escolherPergunta });
        perfil = r.perfil; estado = r.estado;
        if (estado.no !== "REFINAR") { m.sobram += r.contagem!; break; }
        m.perguntas++;
        const chips = r.blocos[0].chips!, chave = chips.find((c) => c.rotulo === "Tanto faz")!.escolha.refino!;
        // a vontade depende da pessoa e do atributo, nunca da ordem das perguntas
        const seImporta = sorteio(numero(`${s}|${alvo.id}|${chave}`))() < (preferidos.includes(chave) ? liga.preferido : liga.outro);
        const v = alvo.atributos[chave];
        const resposta = !seImporta || typeof v !== "boolean" ? "Tanto faz" : v ? "Tem que ter" : "Prefiro sem";
        if (resposta === "Tanto faz") m.inuteis++;
        escolha = chips.find((c) => c.rotulo === resposta)!.escolha;
      }
      m.buscas++;
      if (!filtrar([alvo], perfil).length) m.perdeu++;
    }
  }
  for (const k of ["perguntas", "sobram", "inuteis"] as const) m[k] = m[k] / m.buscas;
  return m;
}
