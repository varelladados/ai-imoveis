// Camada de vibe: sinônimos -> tag -> sinais do anúncio. A regra de ouro: só vale o que o anúncio informa.
import { describe, expect, it } from "vitest";
import { ENTRADAS } from "../nucleo/dicionario";
import { interpretarPorRegras } from "../nucleo/interpretador/regras";
import { atende, avaliar, ordenar, passa } from "../nucleo/aderencia";
import { conversar } from "../nucleo/fluxo/motor";
import { interpretadorRegras } from "../nucleo/interpretador/regras";
import { fonteSeed } from "../nucleo/fontes";
import { aplicarOps } from "../nucleo/perfil/ops";
import { normalizar, ROTULOS } from "../nucleo/texto";
import { atendeVibe, tagsDoImovel, VIBES } from "../nucleo/vibes";
import { estadoInicial, perfilVazio, type Imovel, type Peso } from "../nucleo/tipos";
import seed from "../dados/seed/imoveis.json";

const base = seed as unknown as Imovel[];
const ler = (t: string) => interpretarPorRegras(t, { perfil: perfilVazio(), memorias: [], aguardando: [] }).ops;
const imovel = (m: Partial<Imovel>): Imovel => ({ ...base[0], quartos: 1, area: 60, ...m, atributos: m.atributos ?? {} });
const pedindo = (chave: string, peso: Peso) => aplicarOps(perfilVazio(), [{ op: "attr", chave, valor: true, peso }]);

describe("configuração", () => {
  it("nenhum sinônimo de vibe repete outro termo do dicionário (o repetido seria ignorado calado)", () => {
    const formas = ENTRADAS.flatMap((e) => [...new Set([e.t, ...e.v].map(normalizar))].map((f) => ({ f, dono: e.t })));
    const daVibe = new Set(VIBES.flatMap((v) => [v.t, ...v.v]).map(normalizar));
    expect(formas.filter((x, i) => daVibe.has(x.f) && formas.some((y, j) => j !== i && y.f === x.f))).toEqual([]);
  });

  it("cada sinal aponta para um dado que existe no seed, e cada tag separa os imóveis", () => {
    const chaves = new Set(base.flatMap((i) => Object.keys(i.atributos)));
    for (const v of VIBES) {
      expect(v.minimo, v.id).toBeLessThanOrEqual(v.sinais.length);
      for (const s of v.sinais) {
        expect(!!s.attr !== !!s.campo, v.id).toBe(true);
        if (s.attr) expect(chaves.has(s.attr), `${v.id}: ${s.attr}`).toBe(true);
      }
      const n = base.filter((i) => atendeVibe(i, `vibe_${v.id}`) === true).length;
      expect(n, v.id).toBeGreaterThan(0);
      expect(n, v.id).toBeLessThan(base.length * 0.8);
      expect(ROTULOS[`vibe_${v.id}`]).toBe(v.t);
    }
  });
});

describe("a frase vira tag", () => {
  it.each(VIBES.flatMap((v) => [v.t, ...v.v].map((f) => [f, v.id] as const)))("%s -> %s", (frase, id) => {
    expect(ler(`quero ${frase}`)).toContainEqual({ op: "attr", chave: `vibe_${id}`, valor: true, peso: "desejavel" });
  });

  it.each([
    ["tem que ter luz natural", "obrigatorio"],
    ["nada de aconchegante", "excluir"],
  ])("%s: o peso segue o que a pessoa disse", (frase, peso) => {
    expect(ler(frase)[0]).toMatchObject({ op: "attr", peso });
  });

  it("convive com o dicionário: não rouba seguro fiança, sala comercial nem sol da manhã", () => {
    expect(ler("aceita seguro fiança")).toEqual([{ op: "attr", chave: "garantia", valor: "seguro_fianca", peso: "obrigatorio" }]);
    expect(ler("procuro um escritório")).toEqual([{ op: "add", caminho: "tipo", valor: "sala_comercial" }]);
    expect(ler("sol da manhã")).toEqual([{ op: "attr", chave: "posicao_solar", valor: "nascente", peso: "obrigatorio" }]);
  });

  it("o que nenhum dado sustenta não vira tag", () => {
    expect(ler("um lugar silencioso")).toEqual([]);
  });
});

describe("a tag sai do que o anúncio informa", () => {
  it("vale, não vale e não informa", () => {
    expect(atende(imovel({ atributos: { churrasqueira: true } }), "vibe_receber", true)).toBe(true);
    expect(atende(imovel({ atributos: { churrasqueira: false, varanda_gourmet: false } }), "vibe_receber", true)).toBe(false);
    expect(atende(imovel({ atributos: { churrasqueira: false } }), "vibe_receber", true)).toBe(null);
  });

  it("quando pede dois sinais, um só não basta; e falta de dado só conta se ainda puder completar", () => {
    expect(atendeVibe(imovel({ atributos: { reformado: true, armarios: true } }), "vibe_pronto")).toBe(true);
    expect(atendeVibe(imovel({ atributos: { reformado: true } }), "vibe_pronto")).toBe(null);
    expect(atendeVibe(imovel({ atributos: { reformado: true, armarios: false, mobilia: "nao" } }), "vibe_pronto")).toBe(false);
    expect(atendeVibe(imovel({ atributos: { armarios: false, mobilia: "nao" } }), "vibe_pronto")).toBe(false);
  });

  it("limites: 800 m do metrô vale, 850 não; vibe desconhecida não afirma nada", () => {
    expect(atendeVibe(imovel({ atributos: { metro_m: 800 } }), "vibe_sem_carro")).toBe(true);
    expect(atendeVibe(imovel({ atributos: { metro_m: 850 } }), "vibe_sem_carro")).toBe(false);
    expect(atendeVibe(imovel({}), "vibe_inventada")).toBe(null);
  });

  it("cada tag da página diz por quê", () => {
    const tags = tagsDoImovel(imovel({ quartos: 3, area: 100, atributos: { metro_m: 400, posicao_solar: "nascente" } }));
    expect(tags.map((t) => [t.chave, t.motivos])).toEqual([
      ["vibe_sol", ["sol da manhã"]], ["vibe_familia", ["3 quartos", "100 m²"]],
      ["vibe_trabalho", ["3 quartos"]], ["vibe_sem_carro", ["a 400 m do metrô"]],
    ]);
    for (const i of base) for (const t of tagsDoImovel(i)) expect(t.motivos.length).toBeGreaterThan(0);
  });
});

describe("na busca", () => {
  it("'seria bom' ordena sem esconder; 'tem que ter' filtra; 'sem' tira", () => {
    const tem = base.filter((i) => atendeVibe(i, "vibe_receber") === true).length;
    expect(base.filter((i) => passa(i, pedindo("vibe_receber", "desejavel")))).toHaveLength(base.length);
    expect(base.filter((i) => passa(i, pedindo("vibe_receber", "obrigatorio")))).toHaveLength(tem);
    expect(base.filter((i) => passa(i, pedindo("vibe_receber", "excluir")))).toHaveLength(base.length - tem);
    const ordem = ordenar(base, pedindo("vibe_receber", "desejavel")).map((a) => atendeVibe(a.imovel, "vibe_receber") === true);
    expect(ordem.lastIndexOf(true)).toBe(tem - 1);
  });

  it("a etiqueta diz em que se baseou, ou o que falta", () => {
    const et = (atributos: Imovel["atributos"]) => avaliar(imovel({ atributos }), pedindo("vibe_receber", "desejavel")).etiquetas;
    expect(et({ churrasqueira: true })).toEqual(["atende tudo", "espaço para receber: churrasqueira"]);
    expect(et({ churrasqueira: false, varanda_gourmet: false })).toEqual(["sem sinal de espaço para receber"]);
    expect(et({})).toEqual(["não informa sobre espaço para receber"]);
  });

  it("conversa inteira: a vibe entra na ficha e a prévia só traz imóvel que sustenta", async () => {
    const r = await conversar(
      { mensagem: "alugar apartamento 2 quartos até 6 mil em Águas Claras, gosto de receber e queria muita luz", perfil: perfilVazio(), estado: estadoInicial(), memorias: [] },
      { fonte: fonteSeed(), interpretador: interpretadorRegras },
    );
    expect(r.estado.no).toBe("PREVIA");
    expect(r.perfil.atributos.map((a) => [a.chave, a.peso]).sort()).toEqual([["vibe_receber", "desejavel"], ["vibe_sol", "desejavel"]]);
    expect(r.blocos[0].texto).toContain("espaço para receber (seria bom)");
    expect(atendeVibe(base.find((i) => i.id === r.blocos[0].imoveis![0].id)!, "vibe_receber")).toBe(true);
  });
});
