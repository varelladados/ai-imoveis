// A pergunta de refino (nucleo/aderencia.ts) e a medição dela (nucleo/fluxo/medir.ts).
// Para ver os números: npx vitest run testes/pergunta.test.ts
import { describe, expect, it } from "vitest";
import { ganhoDaPergunta, melhorPergunta } from "../nucleo/aderencia";
import { medir, sorteio, type Medida } from "../nucleo/fluxo/medir";
import type { EscolherPergunta } from "../nucleo/fluxo/motor";
import { ROTULOS } from "../nucleo/texto";
import { perfilVazio, type Imovel } from "../nucleo/tipos";
import seed from "../dados/seed/imoveis.json";

const base = seed as unknown as Imovel[];
const com = (atributos: Imovel["atributos"][]) => atributos.map((a, k) => ({ ...base[0], id: `T${k}`, atributos: a }));

// outras formas de escolher, só para comparar; as mesmas candidatas da fórmula de verdade
const escolher = (nota: (q: number, preferido: boolean) => number): EscolherPergunta => (itens, p, ja, preferidos) => {
  const usados = new Set([...p.atributos.map((a) => a.chave), ...ja]);
  let melhor: { chave: string; tem: number; total: number; g: number } | null = null;
  for (const chave of new Set(itens.flatMap((i) => Object.keys(i.atributos)))) {
    const tem = itens.filter((i) => i.atributos[chave] === true).length, q = tem / itens.length;
    if (usados.has(chave) || !ROTULOS[chave] || q < 0.15 || q > 0.85) continue;
    const g = nota(q, preferidos.includes(chave));
    if (!melhor || g > melhor.g) melhor = { chave, tem, total: itens.length, g };
  }
  return melhor;
};
const entropia = (q: number) => -(q * Math.log2(q) + (1 - q) * Math.log2(1 - q));
const anterior = escolher((q, pref) => entropia(q) + (pref ? 0.08 : 0)); // a fórmula até 2026-12-19

describe("ganho da pergunta", () => {
  it("vale 1 bit quando divide ao meio, zero quando não divide, e menos quando o anúncio não informa", () => {
    expect(ganhoDaPergunta(10, 10, 20)).toBeCloseTo(1);
    expect(ganhoDaPergunta(0, 20, 20)).toBe(0);
    expect(ganhoDaPergunta(20, 0, 20)).toBe(0);
    expect(ganhoDaPergunta(10, 2, 20)).toBeCloseTo(0.6);
  });

  it("entre dois que dividem igual, pergunta o que os anúncios informam", () => {
    const itens = com(Array.from({ length: 20 }, (_, k): Imovel["atributos"] => (k < 10 ? { piscina: true, academia: true } : { academia: false })));
    expect(melhorPergunta(itens, perfilVazio(), [], [])!.chave).toBe("academia");
    expect(melhorPergunta(itens, perfilVazio(), ["academia"], [])!.chave).toBe("piscina"); // não repete
  });

  it("o preferido do template desempata, mas não vence uma divisão muito melhor", () => {
    const itens = com(Array.from({ length: 20 }, (_, k): Imovel["atributos"] => ({ piscina: k < 10, academia: k < 9, quintal: k < 3 })));
    expect(melhorPergunta(itens, perfilVazio(), [], ["academia"])!.chave).toBe("academia");
    expect(melhorPergunta(itens, perfilVazio(), [], ["quintal"])!.chave).toBe("piscina");
  });
});

describe("medição: 14 buscas largas do seed, pessoas simuladas com sorteio fixo", () => {
  // quanto a pessoa liga para os atributos: sem preferência, e preferindo os do template
  for (const liga of [{ preferido: 0.5, outro: 0.5 }, { preferido: 0.6, outro: 0.3 }, { preferido: 0.8, outro: 0.2 }]) {
    it(`liga ${liga.preferido * 100}% para os preferidos e ${liga.outro * 100}% para os outros`, async () => {
      const acaso = sorteio(7);
      const atual = await medir(base, undefined, liga), antes = await medir(base, anterior, liga), sorteada = await medir(base, escolher(() => acaso()), liga);
      const linha = (n: string, m: Medida) => `${n}: ${m.perguntas.toFixed(2)} perguntas, ${m.inuteis.toFixed(2)} sem efeito, sobram ${m.sobram.toFixed(1)}`;
      console.log([linha("atual", atual), linha("anterior", antes), linha("sorteada", sorteada)].join("\n"));
      expect(atual.buscas).toBeGreaterThan(1000);
      expect(atual.perdeu).toBe(0); // responder a verdade nunca esconde o imóvel que a pessoa quer
      expect(atual.perguntas).toBeLessThan(sorteada.perguntas);
      expect(atual.sobram).toBeLessThan(antes.sobram);
      expect(atual.perguntas).toBeLessThan(antes.perguntas + 0.2); // pergunta no máximo um pouco mais que a anterior
    });
  }
});
