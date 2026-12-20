// O mapa por bairro. Cada ponto é o centro do bairro, nunca o endereço do imóvel: o anúncio não traz
// a posição, e um ponto exato prometeria o que ninguém informou.
import config from "../config/mapa.json";
import type { Imovel, Op } from "./tipos";

export interface PontoDoMapa { bairro: string; n: number; lat: number; lon: number }
export interface DadosDoMapa { pontos: PontoDoMapa[]; semPonto: number }

const CENTROS = new Map(Object.entries(config.bairros));
export const BLOCOS = config.blocos;

export function pontosDoMapa(itens: Pick<Imovel, "bairro">[]): DadosDoMapa {
  const n = new Map<string, number>();
  let semPonto = 0;
  for (const { bairro } of itens) {
    if (CENTROS.has(bairro)) n.set(bairro, (n.get(bairro) ?? 0) + 1);
    else semPonto++;
  }
  const pontos = [...n].map(([bairro, qtd]) => { const [lat, lon] = CENTROS.get(bairro)!; return { bairro, n: qtd, lat, lon }; })
    .sort((a, b) => b.n - a.n || a.bairro.localeCompare(b.bairro, "pt-BR"));
  return { pontos, semPonto };
}

// Tocar num bairro troca o lugar da busca por ele; metrô perto e o resto da ficha ficam.
export const opsSoEsteBairro = (bairro: string): Op[] => [
  { op: "limpar", caminho: "localizacao.regioes" },
  { op: "limpar", caminho: "localizacao.bairros" },
  { op: "limpar", caminho: "localizacao.quadras" },
  { op: "add", caminho: "localizacao.bairros", valor: bairro },
];
