// Favoritos: o anúncio que saiu do ar continua na lista, com o nome e a anotação.
import { describe, expect, it } from "vitest";
import { comTitulos, foraDoAr, type Favoritos } from "../nucleo/favoritos";

const EM = "2026-12-01T12:00:00.000Z";
const fav = (): Favoritos => ({ B: { nota: "perto da escola", em: EM }, A: { nota: "", em: EM, titulo: "Apto na Asa Norte" } });

describe("favorito que saiu do ar", () => {
  it("guarda o título de quem ainda existe, sem mexer na anotação nem criar favorito", () => {
    const f = fav(), n = comTitulos(f, [{ id: "B", titulo: "Casa no Guará" }, { id: "A", titulo: "Apto na Asa Norte" }, { id: "Z", titulo: "Outro" }]);
    expect(n).toEqual({ B: { nota: "perto da escola", em: EM, titulo: "Casa no Guará" }, A: f.A });
    expect(f).toEqual(fav());
  });

  it("sem nada a mudar, devolve o mesmo objeto", () => {
    const f = fav();
    expect(comTitulos(f, [{ id: "A", titulo: "Apto na Asa Norte" }])).toBe(f);
    expect(comTitulos(f, [{ id: "constructor", titulo: "x" }])).toBe(f);
  });

  it("lista só o que saiu e ainda está guardado, com o nome guardado ou o código", () => {
    expect(foraDoAr(fav(), ["A", "B", "Z"])).toEqual([
      { id: "B", titulo: "Anúncio B", nota: "perto da escola" }, { id: "A", titulo: "Apto na Asa Norte", nota: "" }]);
    expect(foraDoAr(fav(), [])).toEqual([]);
  });
});
