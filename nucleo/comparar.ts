// Comparar imóveis lado a lado: uma linha por característica, uma coluna por imóvel.
// Só organiza o que o anúncio informa; o que ele não informa aparece como "não informa".
import { custoMensal, foraDoCusto } from "./aderencia";
import { codigosDoEndereco } from "./codigos";
import { brl, NOME_TIPO, ROTULOS, rotuloAtributo } from "./texto";
import type { Imovel } from "./tipos";

export const MAX_COMPARAR = 4;

export interface LinhaComparacao {
  rotulo: string;
  valores: string[];
  menor?: number[]; // colunas com o menor valor, quando menor é melhor (preço, custo, R$/m²)
}
export interface Comparacao {
  cabecalho: { id: string; titulo: string; bairro: string; intencao: Imovel["intencao"] }[];
  linhas: LinhaComparacao[];
  avisos: string[];
}

// Os códigos que vieram no endereço: sem repetidos, só o formato de código, no máximo MAX_COMPARAR.
export const idsParaComparar = (bruto: string | string[] | undefined): string[] => codigosDoEndereco(bruto, MAX_COMPARAR);

const menores = (nums: (number | null)[]): number[] | undefined => {
  const validos = nums.filter((n): n is number => n != null);
  if (validos.length < 2) return undefined;
  const min = Math.min(...validos);
  if (validos.every((n) => n === min)) return undefined; // empate geral não destaca ninguém
  return nums.flatMap((n, k) => (n === min ? [k] : []));
};

const NAO_INFORMA = "não informa";
// null = não informa; 0 tem o seu próprio texto
const ou = (n: number | null, zero: string, f: (n: number) => string = String) => (n == null ? NAO_INFORMA : n ? f(n) : zero);

function valorAtributo(chave: string, v: Imovel["atributos"][string] | undefined): string {
  if (v === undefined) return NAO_INFORMA;
  if (chave === "andar") return v === 0 ? "térreo" : `${v}º`;
  if (chave === "metro_m") return `a ${v} m`;
  if (typeof v === "boolean") return v ? "sim" : "não";
  return rotuloAtributo(chave, v);
}

export function comparar(imoveis: Imovel[]): Comparacao {
  const lista = imoveis.slice(0, MAX_COMPARAR);
  const avisos: string[] = [];
  const intencoes = new Set(lista.map((i) => i.intencao));
  const mistura = intencoes.size > 1;
  if (mistura) avisos.push("A lista mistura aluguel e venda: os preços não se comparam entre si.");

  const linha = (rotulo: string, f: (i: Imovel) => string, num?: (i: Imovel) => number | null): LinhaComparacao => {
    const l: LinhaComparacao = { rotulo, valores: lista.map(f) };
    if (num && !mistura) { const m = menores(lista.map(num)); if (m) l.menor = m; }
    return l;
  };
  const aluguel = (i: Imovel) => i.intencao === "alugar";

  const linhas: LinhaComparacao[] = [
    linha("Tipo", (i) => NOME_TIPO[i.tipo]),
    linha("Para", (i) => (aluguel(i) ? "alugar" : "comprar")),
    linha("Preço", (i) => `${brl(i.preco)}${aluguel(i) ? "/mês" : ""}`, (i) => i.preco),
    linha("Condomínio", (i) => ou(i.condominio, "não tem", (n) => `${brl(n)}/mês`), (i) => i.condominio),
    linha("IPTU", (i) => (i.iptu == null ? NAO_INFORMA : `${brl(i.iptu)}${aluguel(i) ? "/mês" : "/ano"}`), (i) => i.iptu),
  ];
  if (lista.some(aluguel)) linhas.push(linha("Total por mês", (i) => (aluguel(i) ? `${brl(custoMensal(i))}${foraDoCusto(i).length ? `, sem ${foraDoCusto(i).join(" e ")}` : ""}` : "—"), (i) => (aluguel(i) && !foraDoCusto(i).length ? custoMensal(i) : null)));
  linhas.push(
    linha("Preço por m²", (i) => (i.area ? `${brl(i.preco / i.area)}${aluguel(i) ? "/mês" : ""}` : i.area == null ? NAO_INFORMA : "—"), (i) => (i.area ? i.preco / i.area : null)),
    linha("Área", (i) => ou(i.area, NAO_INFORMA, (n) => `${n} m²`)),
    linha("Quartos", (i) => ou(i.quartos, "—")),
    linha("Suítes", (i) => ou(i.suites, "—")),
    linha("Vagas", (i) => ou(i.vagas, "sem vaga")),
  );

  // os atributos que pelo menos um deles informa, na ordem dos rótulos
  const chaves = new Set(lista.flatMap((i) => Object.keys(i.atributos)));
  const ordem = [...Object.keys(ROTULOS).filter((k) => chaves.has(k)), ...[...chaves].filter((k) => !(k in ROTULOS)).sort()];
  for (const k of ordem) {
    const rot = k === "metro_m" ? "Metrô" : (ROTULOS[k] ?? k.replace(/_/g, " "));
    linhas.push({ rotulo: rot[0].toUpperCase() + rot.slice(1), valores: lista.map((i) => valorAtributo(k, i.atributos[k])) });
  }

  return {
    cabecalho: lista.map((i) => ({ id: i.id, titulo: `${NOME_TIPO[i.tipo][0].toUpperCase()}${NOME_TIPO[i.tipo].slice(1)} · ${i.endereco}`, bairro: i.bairro, intencao: i.intencao })),
    linhas,
    avisos,
  };
}
