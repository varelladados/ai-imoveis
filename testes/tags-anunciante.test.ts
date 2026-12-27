// O anunciante escreve à vontade; o app só propõe tag, e diz de que expressão ela saiu.
import { describe, expect, it } from "vitest";
import bruto from "../config/tags-anunciante.json";
import { proporTags } from "../nucleo/tags-anunciante";
import { normalizar } from "../nucleo/texto";
import { VIBES } from "../nucleo/vibes";

const chaves = (t: string) => proporTags(t).map((x) => x.chave.replace("vibe_", ""));

describe("tags propostas a partir do texto do anunciante", () => {
  it("lê o texto inteiro e mostra o trecho de cada tag", () => {
    expect(proporTags("Apartamento BEM ILUMINADO e arejado.\nPrédio silencioso, com área de lazer; ótimo para receber os amigos!")).toEqual([
      { chave: "vibe_receber", rotulo: "espaço para receber", trecho: "receber os amigos" },
      { chave: "vibe_sol", rotulo: "luz do sol", trecho: "bem iluminado" },
      { chave: "vibe_arejado", rotulo: "ambiente arejado", trecho: "arejado" },
      { chave: "vibe_lazer", rotulo: "lazer em casa", trecho: "área de lazer" },
      { chave: "vibe_silencioso", rotulo: "silencioso", trecho: "silencioso" },
    ]);
  });

  it.each([...VIBES, ...bruto.tags].flatMap((x) => [x.t, ...x.v].map((f) => [f, x.id] as const)))("%s -> %s", (frase, id) => {
    expect(chaves(`Imóvel com ${frase}.`)).toContain(id);
  });

  it.each(["Não é silencioso", "sem área de lazer", "pouca claridade", "não é um prédio muito tranquilo", "nem arejado"])("%s: negado não vira tag", (frase) => {
    expect(chaves(frase)).toEqual([]);
  });

  it("a negação não passa da vírgula, do 'e' nem do 'mas', e uma afirmação basta", () => {
    expect(chaves("sem barulho e bem arejado")).toEqual(["arejado", "silencioso"]);
    expect(chaves("sem garagem, silencioso")).toEqual(["silencioso"]);
    expect(chaves("não tem piscina mas é arejado")).toEqual(["arejado"]);
    expect(chaves("A sala não é arejada. Os quartos são bem arejados e a cozinha é arejada")).toEqual(["arejado"]);
  });

  it("palavra parecida não conta, e texto sem tag volta vazio", () => {
    expect(chaves("compactador de lixo, intranquilo")).toEqual([]);
    expect(chaves("")).toEqual([]);
  });

  it("nenhuma tag ou forma se repete entre os dois arquivos", () => {
    const todas = [...VIBES, ...bruto.tags];
    expect(new Set(todas.map((x) => x.id)).size).toBe(todas.length);
    const formas = todas.flatMap((x) => [...new Set([x.t, ...x.v].map(normalizar))]);
    expect(formas.filter((f, i) => formas.indexOf(f) !== i)).toEqual([]);
  });
});
