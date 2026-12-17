// Comparar imóveis lado a lado: uma linha por característica, uma coluna por imóvel.
// Só organiza o que o anúncio informa; o que ele não informa aparece como "não informa".
import { custoMensal } from "./aderencia";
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
export function idsParaComparar(bruto: string | string[] | undefined): string[] {
  const texto = Array.isArray(bruto) ? bruto.join(",") : bruto ?? "";
  const vistos: string[] = [];
  for (const id of texto.split(",").map((s) => s.trim())) {
    if (/^[A-Za-z0-9-]{1,40}$/.test(id) && !vistos.includes(id)) vistos.push(id);
    if (vistos.length === MAX_COMPARAR) break;
  }
  return vistos;
}

const menores = (nums: (number | null)[]): number[] | undefined => {
  const validos = nums.filter((n): n is number => n != null);
  if (validos.length < 2) return undefined;
  const min = Math.min(...validos);
  if (validos.every((n) => n === min)) return undefined; // empate geral não destaca ninguém
  return nums.flatMap((n, k) => (n === min ? [k] : []));
};

function valorAtributo(chave: string, v: Imovel["atributos"][string] | undefined): string {
  if (v === undefined) return "não informa";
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
    linha("Condomínio", (i) => (i.condominio ? `${brl(i.condominio)}/mês` : "não tem"), (i) => i.condominio),
    linha("IPTU", (i) => `${brl(i.iptu)}${aluguel(i) ? "/mês" : "/ano"}`, (i) => i.iptu),
  ];
  if (lista.some(aluguel)) linhas.push(linha("Total por mês", (i) => (aluguel(i) ? brl(custoMensal(i)) : "—"), (i) => (aluguel(i) ? custoMensal(i) : null)));
  linhas.push(
    linha("Preço por m²", (i) => (i.area ? `${brl(i.preco / i.area)}${aluguel(i) ? "/mês" : ""}` : "—"), (i) => (i.area ? i.preco / i.area : null)),
    linha("Área", (i) => `${i.area} m²`),
    linha("Quartos", (i) => (i.quartos ? String(i.quartos) : "—")),
    linha("Suítes", (i) => (i.suites ? String(i.suites) : "—")),
    linha("Vagas", (i) => (i.vagas ? String(i.vagas) : "sem vaga")),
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
