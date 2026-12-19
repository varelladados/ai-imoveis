// Códigos no endereço e os caminhos que se compartilham (nucleo/codigos.ts).
import { describe, expect, it } from "vitest";
import { caminhoDaLista, caminhoDoImovel, codigosDoEndereco, MAX_LISTA } from "../nucleo/codigos";

describe("códigos no endereço", () => {
  it("tira repetidos e o que não é código, e respeita o máximo", () => {
    expect(codigosDoEndereco("F0001,F0001, F0002,a b,<x>,../etc", 10)).toEqual(["F0001", "F0002"]);
    expect(codigosDoEndereco("A,B,C", 2)).toEqual(["A", "B"]);
    expect(codigosDoEndereco(undefined, 3)).toEqual([]);
  });
});

describe("caminhos compartilhados", () => {
  it("o do imóvel leva só o código", () => {
    expect(caminhoDoImovel("F0001")).toBe("/imovel/F0001");
  });
  it("o da lista leva só os códigos, no máximo MAX_LISTA", () => {
    expect(caminhoDaLista(["F0002", "F0004"])).toBe("/lista?ids=F0002,F0004");
    const muitos = Array.from({ length: MAX_LISTA + 5 }, (_, k) => `F${String(k).padStart(4, "0")}`);
    expect(caminhoDaLista(muitos).split("=")[1].split(",")).toHaveLength(MAX_LISTA);
  });
  it("nada que não seja código passa para o link", () => {
    expect(caminhoDaLista(["F0002", "perto do trabalho", "bruno@exemplo.com"])).toBe("/lista?ids=F0002");
  });
});