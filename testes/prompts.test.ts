// Prompts versionados: o registro e os arquivos têm de concordar, e versão registrada não muda.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { impressao, lacunas, montarPrompt, PROMPTS, textoDoPrompt, versaoAtual } from "../nucleo/prompts";
import { criarInterpretadorIA, promptDeExtracao } from "../nucleo/interpretador/ia";
import { perfilVazio } from "../nucleo/tipos";

const versoes = Object.entries(PROMPTS).flatMap(([nome, p]) => p.versoes.map((v) => ({ nome, p, v })));

describe("prompts versionados", () => {
  it.each(versoes)("$nome v$v.n: o texto é o registrado (mudou? crie a próxima versão)", ({ nome, v }) => {
    expect(v.arquivo).toBe(`${nome}.v${v.n}.md`);
    expect(impressao(textoDoPrompt(nome, v.n))).toBe(v.sha256);
  });

  it.each(versoes)("$nome v$v.n: só usa lacunas declaradas", ({ nome, p, v }) => {
    expect(lacunas(textoDoPrompt(nome, v.n)).filter((x) => !p.variaveis.includes(x))).toEqual([]);
  });

  it("numera de 1 em diante, aponta para uma versão que existe e não deixa arquivo sem registro", () => {
    for (const p of Object.values(PROMPTS)) {
      expect(p.versoes.map((v) => v.n)).toEqual(p.versoes.map((_, i) => i + 1));
      expect(p.versoes.some((v) => v.n === p.atual)).toBe(true);
    }
    expect(readdirSync("config/prompts").filter((f) => f.endsWith(".md")).sort()).toEqual(versoes.map(({ v }) => v.arquivo).sort());
  });

  it("preenche numa passada só: valor com cara de lacuna ou de padrão de troca entra como texto", () => {
    const valores = { chavesDeAtributo: "k", bairros: "b", termosAmbiguos: "t", perfilAtual: "{{bairros}} $& $1", aguardando: "nenhum" };
    const t = montarPrompt("extrair", valores, 1);
    expect(t).toContain("Ficha atual: {{bairros}} $& $1");
    expect(t).toContain("Campos que o app acabou de perguntar: nenhum");
  });

  it("falta de valor, versão ou nome é erro, não prompt quebrado", () => {
    expect(() => montarPrompt("extrair", { bairros: "x" })).toThrow(/falta o valor/);
    expect(() => textoDoPrompt("extrair", 99)).toThrow(/sem registro/);
    expect(() => textoDoPrompt("constructor")).toThrow(/sem registro/);
  });

  it("o interpretador com IA usa a versão atual, sem lacuna sobrando, e diz qual foi", () => {
    const t = promptDeExtracao({ perfil: perfilVazio(), memorias: [], aguardando: ["orcamento.max"] });
    expect(lacunas(t)).toEqual([]);
    expect(t).toContain("Asa Norte");
    expect(t).toContain("orcamento.max");
    expect(criarInterpretadorIA("gateway").id).toBe(`gateway (${versaoAtual("extrair")})`);
  });
});
