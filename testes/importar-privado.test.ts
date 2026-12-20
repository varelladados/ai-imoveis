// O importador da fonte privada com um catálogo inventado: o que falta no anúncio continua faltando,
// do arquivo até a tela. Roda uma cópia do script numa pasta temporária e nunca toca em dados/privado/.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { avaliar, filtrar, filtrosDinamicos, resumir } from "../nucleo/aderencia";
import { comparar } from "../nucleo/comparar";
import { fichaParaIA } from "../nucleo/ficha";
import { comparaveisDe } from "../nucleo/opiniao";
import { perfilVazio, type Imovel } from "../nucleo/tipos";

const base = { bairro: "Asa Norte", end: "SQN 999 Bloco A", al: 3000, links: [["Portal de Teste", "https://exemplo.invalid/1"]], fotos: [], an: "Teste" };
const catalogo = [
  { ...base, area: null, cond: null, iptu: null, vagas: 0, v: "nao", mob: false, desc: "Texto inventado." },
  { ...base, area: 60.4, cond: 500, iptu: 1200, vagas: 1, v: "sim", mob: true, desc: "Apartamento inventado de 3 quartos, 1 suíte." },
  { ...base, area: 70, cond: 0, iptu: 0, vagas: null, v: "nao", quartos: 1, desc: "Opções de 2 a 3 quartos." },
  { ...base, area: 70, vagas: "", desc: "Opções de 2 ou 3 quartos." },
  { ...base, area: 70, desc: "Antigo 3 quartos revertido. Sala ampla, 1 quarto com armário." },
  { ...base, area: 70, quartos: 2, desc: "Antigo 3 quartos, texto inventado." },
  { ...base, area: 70, quartos: null, desc: "Apartamento inventado de 2 quartos." },
];

const dir = mkdtempSync(join(tmpdir(), "importar-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
mkdirSync(join(dir, "scripts"));
copyFileSync("scripts/importar-privado.mjs", join(dir, "scripts", "importar-privado.mjs"));
writeFileSync(join(dir, "dados.json"), JSON.stringify(catalogo));
execFileSync(process.execPath, [join(dir, "scripts", "importar-privado.mjs"), join(dir, "dados.json")], { stdio: "ignore" });
const [vazio, cheio, zero, faixa, revertido, lido, nulo] = JSON.parse(readFileSync(join(dir, "dados", "privado", "imoveis.json"), "utf-8")) as Imovel[];

describe("importar-privado", () => {
  it("o que o catálogo não informa vira null ou fica de fora", () => {
    expect(vazio).toMatchObject({ condominio: null, iptu: null, quartos: null, suites: null, vagas: null, area: null });
    expect(vazio.atributos).toEqual({});
    expect(faixa).toMatchObject({ condominio: null, iptu: null, quartos: null, vagas: null });
    expect(revertido.quartos).toBeNull();
  });
  it("o número de quartos do catálogo vale mais que o texto; sem ele, vale o texto", () => {
    expect(lido.quartos).toBe(2);
    expect(nulo.quartos).toBe(2);
  });
  it("o que ele informa entra, e zero de condomínio continua sendo zero", () => {
    expect(cheio).toMatchObject({ condominio: 500, iptu: 100, quartos: 3, suites: 1, vagas: 1, area: 60 });
    expect(cheio.atributos).toMatchObject({ varanda: true, mobilia: "sim" });
    expect(zero).toMatchObject({ condominio: 0, iptu: 0, quartos: 1, vagas: null });
  });
});

describe("dado que falta, no app", () => {
  it("a comparação e a ficha dizem 'não informa', e o total incompleto não ganha destaque de menor", () => {
    const c = comparar([vazio, cheio, zero]);
    const l = (r: string) => c.linhas.find((x) => x.rotulo === r)!;
    for (const r of ["Condomínio", "IPTU", "Área", "Quartos", "Suítes", "Vagas", "Preço por m²"]) expect(l(r).valores[0], r).toBe("não informa");
    expect(l("Condomínio").valores[2]).toBe("não tem");
    expect(l("Total por mês").valores[0]).toMatch(/, sem condomínio e IPTU$/);
    expect(l("Total por mês").menor).toEqual([2]);
    expect(fichaParaIA(vazio)).not.toMatch(/não tem|sem vaga|null/);
  });
  it("o cartão não inventa número", () => {
    const r = resumir(avaliar(vazio, perfilVazio()), perfilVazio());
    expect(r.linha).toBe("Asa Norte");
    expect(r.preco).toMatch(/não informa o condomínio/);
    expect(resumir(avaliar(zero, perfilVazio()), perfilVazio()).preco).not.toMatch(/condomínio/);
  });
  it("quem exige quartos, vaga ou área não recebe anúncio que não informa; sem exigir, recebe", () => {
    const p = (porte: object) => ({ ...perfilVazio(), porte: { ...perfilVazio().porte, ...porte } });
    for (const porte of [{ quartos_min: 2 }, { vagas_min: 1 }, { suites_min: 1 }, { area_min: 30 }, { area_max: 90 }]) expect(filtrar([vazio, cheio], p(porte)), JSON.stringify(porte)).toEqual([cheio]);
    expect(filtrar([vazio], p({ quartos_min: 0 }))).toEqual([vazio]);
  });
  it("teto no total do mês: aparece com o aviso, sem prometer folga", () => {
    const p = perfilVazio(); p.orcamento.max = 5000; p.orcamento.base = "pacote";
    const { etiquetas } = avaliar(vazio, p);
    expect(etiquetas[0]).toBe("não informa condomínio e IPTU");
    expect(etiquetas.join()).not.toMatch(/abaixo do teto|atende tudo/);
  });
  it("os filtros não contam o que falta, e sem área não há comparável", () => {
    expect(filtrosDinamicos([vazio]).map((f) => f.chave)).toEqual(["bairro"]);
    const venda = { ...vazio, intencao: "comprar" as const };
    expect(comparaveisDe([venda], { tipo: "apartamento", bairro: "Asa Norte", area: 60, quartos: null })).toEqual([]);
  });
});
