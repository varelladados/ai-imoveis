// Aplica operações na ficha de busca. É o único lugar que muda o perfil.
import { perfilSchema, type Op, type PerfilDeBusca } from "../tipos";

type Origem = "usuario" | "padrao_do_template" | "memoria";

// Só anda por campos próprios da ficha: "__proto__", "constructor" e afins não são caminho.
// O caminho chega de fora (chip, IA), e sem isto um "set" alcançaria Object.prototype.
const tem = (o: any, k: string) => o != null && typeof o === "object" && !Array.isArray(o) && Object.hasOwn(o, k);

function pai(obj: any, caminho: string): [any, string] {
  const partes = caminho.split(".");
  let o = obj;
  for (const k of partes.slice(0, -1)) { if (!tem(o, k) || o[k] == null) throw new Error(`caminho inválido: ${caminho}`); o = o[k]; }
  return [o, partes[partes.length - 1]];
}

export function aplicarOps(perfil: PerfilDeBusca, ops: Op[], origem: Origem = "usuario"): PerfilDeBusca {
  const p: PerfilDeBusca = structuredClone(perfil);
  p.localizacao.fora ??= [];
  const semEste = (c: "regioes" | "bairros" | "quadras" | "fora", v: unknown) => { p.localizacao[c] = p.localizacao[c].filter((x) => x !== v); };
  for (const op of ops) {
    try {
      if (op.op === "set") {
        const [o, k] = pai(p, op.caminho);
        if (!tem(o, k)) continue;
        o[k] = op.valor; p.origem_dos_campos[op.caminho] = origem;
        if (op.caminho === "orcamento.max") p.orcamento.sem_teto = false;
        if (op.caminho === "orcamento.sem_teto" && op.valor === true) { p.orcamento.max = null; delete p.origem_dos_campos["orcamento.max"]; }
        if (op.caminho === "localizacao.qualquer" && op.valor === true) {
          for (const c of ["regioes", "bairros", "quadras"] as const) { p.localizacao[c] = []; delete p.origem_dos_campos[`localizacao.${c}`]; }
        }
        if (op.caminho === "intencao" && op.valor === "comprar") p.orcamento.base = "venda";
        if (op.caminho === "intencao" && op.valor === "alugar" && p.orcamento.base === "venda") p.orcamento.base = null;
      } else if (op.op === "add") {
        const [o, k] = pai(p, op.caminho);
        if (!tem(o, k) || !Array.isArray(o[k])) continue;
        if (op.caminho === "localizacao.referencias") o[k] = o[k].filter((r: any) => r.texto !== op.valor.texto);
        if (!o[k].some((x: any) => JSON.stringify(x) === JSON.stringify(op.valor))) o[k].push(op.valor);
        // vale o que foi dito por último: recusar tira da lista do que quer, e querer tira da recusa
        if (op.caminho === "localizacao.fora") for (const c of ["regioes", "bairros", "quadras"] as const) semEste(c, op.valor);
        else if (op.caminho.startsWith("localizacao.")) { p.localizacao.qualquer = false; semEste("fora", op.valor); }
        p.origem_dos_campos[op.caminho] = origem;
      } else if (op.op === "limpar") {
        const [o, k] = pai(p, op.caminho);
        if (!tem(o, k)) continue;
        o[k] = Array.isArray(o[k]) ? [] : null;
        delete p.origem_dos_campos[op.caminho];
      } else if (op.op === "attr") {
        p.atributos = p.atributos.filter((a) => a.chave !== op.chave);
        p.atributos.push({ chave: op.chave, valor: op.valor, peso: op.peso });
        p.origem_dos_campos[`atributos.${op.chave}`] = origem;
      } else if (op.op === "rmattr") {
        p.atributos = p.atributos.filter((a) => a.chave !== op.chave);
      } else if (op.op === "pendente") {
        if (!p.pendentes.some((x) => x.termo === op.termo)) p.pendentes.push({ termo: op.termo, motivo: "ambiguo" });
      } else if (op.op === "resolver") {
        p.pendentes = p.pendentes.filter((x) => x.termo !== op.termo);
      }
    } catch { /* op inválida é ignorada: a ficha nunca fica quebrada */ }
  }
  const ok = perfilSchema.safeParse(p);
  return ok.success ? ok.data : perfil; // se o resultado não valida, fica como estava
}
