// Oficina do dicionário: o rascunho muda a leitura, e o arquivo baixado muda só o que o rascunho diz.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENTRADAS, FORMAS, montarFormas, type Entrada } from "../nucleo/dicionario";
import { aplicarRascunho, efeito, experimentar, lerRascunho, montarArquivo, mudancas, oficinaAberta, porSinonimo, problemaDoSinonimo, rascunhoVazio, tirarSinonimo } from "../nucleo/oficina";

const bruto = readFileSync("config/dicionario/termos.json", "utf8");
const termos = JSON.parse(bruto).termos as Entrada[];
const termo = (t: string) => termos.find((e) => e.t === t)!;
const vazio = rascunhoVazio();
const com = (r = vazio) => montarFormas(aplicarRascunho(ENTRADAS, r));

describe("só abre no computador", () => {
  it.each([
    [{ NODE_ENV: "production" }, false], [{}, false], [{ NODE_ENV: "production", OFICINA_DICIONARIO: "0" }, false],
    [{ NODE_ENV: "development" }, true], [{ NODE_ENV: "production", OFICINA_DICIONARIO: "1" }, true],
  ])("%j -> %s", (env, aberta) => expect(oficinaAberta(env)).toBe(aberta));
});

describe("rascunho", () => {
  it("vazio não muda nada", () => {
    expect(com()).toEqual(FORMAS);
    expect(montarArquivo(bruto, vazio)).toBe(bruto);
  });

  it("sinônimo novo passa a ser lido, e diz o que sobrou", () => {
    expect(experimentar("alugar cafofo", com()).sobra).toEqual(["cafofo"]);
    const r = porSinonimo(vazio, termo("kitnet"), "  Cafofo ");
    const l = experimentar("quero alugar cafofo", com(r));
    expect(l.lidas).toContainEqual({ forma: "cafofo", termo: "kitnet" });
    expect(l.efeitos).toEqual(expect.arrayContaining(["intenção: alugar", "tipo: kitnet"]));
    expect(l.sobra).toEqual([]);
  });

  it.each(["", "a", "para", "2", "apê", "APARTAMENTO", "a;b", "x".repeat(61), "luz do sol"])("recusa %j", (s) => {
    expect(problemaDoSinonimo(ENTRADAS, vazio, s)).toBeTruthy();
  });

  it("pôr e tirar se desfazem, e as grafias da mesma forma saem juntas", () => {
    const k = termo("kitnet"), c = termo("comprar");
    expect(tirarSinonimo(porSinonimo(vazio, k, "cafofo"), k, "cafofo")).toEqual(vazio);
    const sem = tirarSinonimo(vazio, c, "à venda");
    expect(sem.menos.comprar).toEqual(["à venda", "a venda"]);
    expect(com(sem).some((f) => f.forma === "a venda")).toBe(false);
    expect(porSinonimo(sem, c, "à venda")).toEqual(vazio);
  });

  it("o que saiu de um termo pode ir para outro", () => {
    const r = tirarSinonimo(vazio, termo("kitnet"), "loft");
    expect(problemaDoSinonimo(ENTRADAS, vazio, "loft")).toContain("kitnet");
    expect(problemaDoSinonimo(ENTRADAS, r, "loft")).toBeNull();
    const m = porSinonimo(r, termo("apartamento"), "loft");
    expect(experimentar("loft", com(m)).efeitos).toEqual(["tipo: apartamento"]);
    expect(mudancas(m)).toBe(2);
    expect(lerRascunho(JSON.parse(JSON.stringify(m)), termos)).toEqual(m);
  });

  it("rascunho estragado ou de dicionário antigo fica de fora", () => {
    for (const x of [null, "x", 1, {}, { mais: 1, menos: [] }, { mais: { "não existe": ["abc"], kitnet: [1, "apê", "de"] }, menos: { kitnet: ["nunca teve"] } }]) expect(lerRascunho(x, termos)).toEqual(vazio);
  });
});

describe("arquivo", () => {
  it("todo termo aceita mudança, e só a linha dele muda", () => {
    for (const e of termos) {
      const novo = montarArquivo(bruto, porSinonimo(vazio, e, "zzteste")), a = bruto.split("\n"), b = novo.split("\n");
      expect(b, e.t).toHaveLength(a.length);
      expect(b.filter((l, i) => l !== a[i]), e.t).toHaveLength(1);
    }
  });
  it("todo termo tem uma descrição do que faz", () => {
    for (const e of ENTRADAS) expect(efeito(e), e.t).not.toMatch(/undefined|null|\[object/);
  });
});
