// Oficina do dicionário: testar uma frase, propor sinônimos e montar o termos.json novo.
// Nada aqui grava no repositório: a pessoa baixa o arquivo, troca, roda os testes e commita.
import { montarFormas, type Entrada, type Forma } from "./dicionario";
import { interpretarPorRegras } from "./interpretador/regras";
import { normalizar, rotuloAtributo } from "./texto";
import { perfilVazio, type Op } from "./tipos";

// termo -> sinônimos a pôr e a tirar
export interface Rascunho { mais: Record<string, string[]>; menos: Record<string, string[]> }
export const rascunhoVazio = (): Rascunho => ({ mais: {}, menos: {} });
const lista = (r: Record<string, string[]>, t: string) => (Object.hasOwn(r, t) ? r[t] : []);
const por = (r: Record<string, string[]>, t: string, v: string[]) => { const n = { ...r }; if (v.length) n[t] = v; else delete n[t]; return n; };
export const mudancas = (r: Rascunho) => [r.mais, r.menos].flatMap((x) => Object.values(x)).reduce((s, v) => s + v.length, 0);

// A oficina só abre no computador (`npm run dev`) ou onde for ligada de propósito.
export const oficinaAberta = (env: Record<string, string | undefined>) => env.NODE_ENV === "development" || env.OFICINA_DICIONARIO === "1";

function variantes(e: Entrada, r: Rascunho): string[] {
  const fora = new Set(lista(r.menos, e.t).map(normalizar));
  return [...e.v.filter((v) => !fora.has(normalizar(v))), ...lista(r.mais, e.t)];
}
export const aplicarRascunho = (entradas: Entrada[], r: Rascunho): Entrada[] => entradas.map((e) => ({ ...e, v: variantes(e, r) }));

// Palavra que aparece em quase toda frase: como sinônimo, preencheria a ficha sem a pessoa pedir.
const COMUNS = new Set("a o e as os um uma de do da dos das em no na nos nas com sem para pra por ate que quero queria ser ter tem mais menos muito bem bom boa nao sim eu me meu minha perto longe".split(" "));

// null = pode entrar
export function problemaDoSinonimo(entradas: Entrada[], r: Rascunho, novo: string): string | null {
  const n = normalizar(novo);
  if (n.length < 2) return "Escreva pelo menos duas letras.";
  if (n.length > 60) return "Longo demais: até 60 letras.";
  if (!/^[a-z0-9]+(?:[ -][a-z0-9]+)*$/.test(n)) return "Use só letras, números, espaço e hífen.";
  if (!/[a-z]/.test(n)) return "Só número não serve: ele se confunde com preço e quartos.";
  if (COMUNS.has(n)) return `"${novo.trim()}" aparece em quase toda frase.`;
  const dono = montarFormas(aplicarRascunho(entradas, r)).find((f) => f.forma === n)?.entrada;
  return dono ? `Já existe, em "${dono.t}".` : null;
}

export function porSinonimo(r: Rascunho, e: Entrada, novo: string): Rascunho {
  const n = normalizar(novo), tirados = lista(r.menos, e.t);
  if (tirados.some((v) => normalizar(v) === n)) return { ...r, menos: por(r.menos, e.t, tirados.filter((v) => normalizar(v) !== n)) };
  return { ...r, mais: por(r.mais, e.t, [...lista(r.mais, e.t), novo.trim().replace(/\s+/g, " ").toLowerCase()]) };
}

export function tirarSinonimo(r: Rascunho, e: Entrada, velho: string): Rascunho {
  const n = normalizar(velho), novos = lista(r.mais, e.t);
  if (novos.some((v) => normalizar(v) === n)) return { ...r, mais: por(r.mais, e.t, novos.filter((v) => normalizar(v) !== n)) };
  // "à venda" e "a venda" são a mesma forma: saem juntas
  return { ...r, menos: por(r.menos, e.t, [...lista(r.menos, e.t), ...e.v.filter((v) => normalizar(v) === n)]) };
}

const CAMPO: Record<string, string> = {
  intencao: "intenção", tipo: "tipo", "localizacao.bairros": "bairro", "localizacao.regioes": "região", "localizacao.quadras": "quadra", "localizacao.fora": "onde não quer",
  "localizacao.qualquer": "qualquer região", "orcamento.max": "preço máximo", "orcamento.min": "preço mínimo", "orcamento.sem_teto": "sem teto de preço",
  "porte.quartos_min": "quartos, no mínimo", "porte.suites_min": "suítes, no mínimo", "porte.vagas_min": "vagas, no mínimo", "porte.area_min": "área mínima", "porte.area_max": "área máxima",
};
export function descreverOp(o: Op): string {
  if (o.op === "attr") return `${o.peso === "excluir" ? "sem " : ""}${rotuloAtributo(o.chave, o.valor)}${o.peso === "desejavel" ? " (seria bom)" : ""}`;
  if (o.op === "rmattr") return `não exige mais ${rotuloAtributo(o.chave, true)}`;
  if (o.op === "set" || o.op === "add") { const c = CAMPO[o.caminho] ?? o.caminho; return o.valor === true ? c : `${c}: ${typeof o.valor === "number" ? o.valor.toLocaleString("pt-BR") : String(o.valor).replace("_", " ")}`; }
  if (o.op === "pendente") return `pergunta o que é "${o.termo}"`;
  return o.op;
}

export function efeito(e: Entrada): string {
  if (e.k === "ambiguo") return `pergunta entre ${(e.opcoes ?? []).map((x) => x.rotulo).join(" | ")}`;
  if (e.k === "attr") return descreverOp({ op: "attr", chave: e.chave!, valor: e.val, peso: e.peso ?? "obrigatorio" });
  const caminho = e.k === "set" ? e.caminho! : { intencao: "intencao", tipo: "tipo", bairro: "localizacao.bairros", regiao: "localizacao.regioes" }[e.k];
  return descreverOp({ op: "set", caminho, valor: e.val });
}

export interface Leitura { lidas: { forma: string; termo: string }[]; efeitos: string[]; sobra: string[] }
export function experimentar(frase: string, formas: Forma[]): Leitura {
  const r = interpretarPorRegras(frase, { perfil: perfilVazio(), memorias: [], aguardando: [] }, formas);
  return {
    lidas: (r.lidas ?? []).map((f) => ({ forma: f.forma, termo: f.entrada.t })),
    efeitos: [...new Set(r.ops.map(descreverOp))],
    sobra: (r.sobra ?? "").split(/[^a-z0-9-]+/).filter((p) => p && !COMUNS.has(p)),
  };
}

// Troca só a lista de sinônimos na linha do termo, para o diff do git mostrar só o que mudou.
export function montarArquivo(bruto: string, r: Rascunho): string {
  const entradas = (JSON.parse(bruto) as { termos: Entrada[] }).termos;
  let saida = bruto;
  for (const e of entradas) {
    if (!lista(r.mais, e.t).length && !lista(r.menos, e.t).length) continue;
    const ini = `{ "t": ${JSON.stringify(e.t)}, "v": `, i = saida.indexOf(ini), fim = saida.indexOf("]", i + ini.length);
    if (i < 0 || fim < 0) throw new Error(`Não achei a linha de "${e.t}" no termos.json.`);
    saida = saida.slice(0, i + ini.length) + `[${variantes(e, r).map((v) => JSON.stringify(v)).join(", ")}]` + saida.slice(fim + 1);
  }
  // confere antes de entregar: o arquivo tem de dizer exatamente o que o rascunho diz
  if (JSON.stringify(JSON.parse(saida).termos) !== JSON.stringify(aplicarRascunho(entradas, r))) throw new Error("O arquivo montado não bate com o rascunho.");
  return saida;
}

// O rascunho guardado no navegador pode ser de um dicionário mais antigo: fica só o que ainda vale.
export function lerRascunho(bruto: unknown, entradas: Entrada[]): Rascunho {
  const b = bruto as Rascunho | null;
  const textos = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === "string") : []);
  let r = rascunhoVazio();
  if (!b || typeof b !== "object") return r;
  for (const e of entradas) {
    for (const v of textos(b.menos && lista(b.menos, e.t))) if (e.v.includes(v) && !lista(r.menos, e.t).includes(v)) r = tirarSinonimo(r, e, v);
  }
  for (const e of entradas) {
    for (const v of textos(b.mais && lista(b.mais, e.t))) if (!problemaDoSinonimo(entradas, r, v)) r = porSinonimo(r, e, v);
  }
  return r;
}
