// Lugar que a pessoa recusa: "não quero Taguatinga", "qualquer bairro menos o Guará", "Asa Sul não".
// Só a posição na frase decide; quem chama diz quais trechos são nome de lugar.
export interface Mencao { i: number; n: number; nome: string }
export type Recusado<M extends Mencao = Mencao> = M & { de: number }; // de = onde começa o "não quero" (ou o próprio lugar, numa lista)

// o que pode ficar entre a recusa e o lugar: "não quero morar no", "sem ser na", "nada em"
const LIGA = String.raw`(?:(?:mais|ser|seja|fique|morar|ficar|ir|que|e|nada|imovel|lugar|bairro|regiao|o|a|os|as|em|no|na|nos|nas|de|do|da|pra|para|pro)\s+){0,4}$`;
const RECUSA = new RegExp(String.raw`\b(?:nao (?:quero|queria|gosto|curto|gostaria|pode|serve|aceito|considero|me mostr[ae])|nem|exceto|fora|tirando|sem|nada|evitar|evito|evite|odeio|detesto|tir[ae]|remov[ae]|exclu[ia])\s+` + LIGA);
// "se não no Guará" e "por que não no Guará?" não recusam
const NAO = new RegExp(String.raw`\bnao\s+` + LIGA);
const NAO_PERGUNTA = new RegExp(String.raw`\b(?:se|por que|porque|pq)\s+nao\s+` + LIGA);
// "3 mil ou menos no Guará" e "pagar menos no Guará" falam de preço: com "no", só vale depois de "qualquer" ou "todos"
const MENOS = /(?:^|(\S+)\s+)menos\s+(?:(?:o|a|os|as|bairro|regiao)\s+){0,2}$/;
const MENOS_EM = /\b(?:qualquer|tod[oa]s?|tudo)\b[^.;]*\bmenos\s+(?:(?:em|no|na|nos|nas|o|a)\s+){1,2}$/;
const MENOS_DE_QUANTIDADE = new Set(["ou", "pelo", "ao", "por", "muito", "pagar", "gastar", "custa", "custe", "custar", "pouco"]);
const LONGE = /((?:\S+\s+){0,3})longe\s+(?:de|do|da|dos|das)\s+$/;
const DEPOIS = /^\s+(?:nao(?:\s+(?:quero|serve|pode|da|gosto|rola|interessa))?|nem pensar|de jeito nenhum)\s*(?:[,.;!]|$|mas\b)/;
const LISTA = /^\s*(?:,\s*)?(?:(e|nem|ou)\s+)?(?:(?:em|no|na|o|a|de|do|da)\s+)?$/;

function inicioDaRecusa(antes: string): number {
  const r = RECUSA.exec(antes);
  if (r) return r.index;
  const nao = NAO.exec(antes);
  if (nao && !NAO_PERGUNTA.test(antes)) return nao.index;
  const menos = MENOS.exec(antes);
  if ((menos && !MENOS_DE_QUANTIDADE.has(menos[1] ?? "")) || MENOS_EM.test(antes)) return antes.lastIndexOf("menos");
  const longe = LONGE.exec(antes);
  if (longe && !/\b(?:nao|nem|sem)\b/.test(longe[1])) return antes.lastIndexOf("longe");
  return -1;
}

export function lugaresRecusados<M extends Mencao>(t: string, mencoes: M[]): Recusado<M>[] {
  const m = [...mencoes].sort((a, b) => a.i - b.i), fora: Recusado<M>[] = [];
  const entre = (k: number) => LISTA.exec(t.slice(m[k - 1].i + m[k - 1].n, m[k].i));
  // "Taguatinga, Sobradinho e Guará" é uma lista só; "Taguatinga, Guará" não diz se o segundo também sai
  const segueLista = (k: number) => {
    const s = entre(k);
    if (!s) return false;
    if (s[1]) return true;
    for (let j = k + 1; j < m.length; j++) { const x = entre(j); if (!x || x[1] === "ou") return false; if (x[1]) return true; }
    return false;
  };
  let anterior = false;
  m.forEach((x, k) => {
    const ini = inicioDaRecusa(t.slice(0, x.i));
    const recusado = ini >= 0 || DEPOIS.test(t.slice(x.i + x.n)) || (anterior && segueLista(k));
    if (recusado) fora.push({ ...x, de: ini >= 0 ? ini : x.i });
    anterior = recusado;
  });
  return fora;
}
