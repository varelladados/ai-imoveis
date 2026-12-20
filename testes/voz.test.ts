import { describe, expect, it } from "vitest";
import { erroDaVoz, juntarFala } from "../nucleo/voz";

describe("ditado", () => {
  it("junta o que foi dito ao que já estava escrito", () => {
    expect(juntarFala("", " apê 2  quartos ")).toBe("apê 2 quartos");
    expect(juntarFala("quero alugar ", "na asa norte")).toBe("quero alugar na asa norte");
    expect(juntarFala("quero alugar", "")).toBe("quero alugar");
  });
  it("explica cada erro e fica quieto quando a pessoa só parou", () => {
    expect(erroDaVoz("aborted")).toBeNull();
    expect(erroDaVoz("not-allowed")).toMatch(/permissões/);
    expect(erroDaVoz("no-speech")).toMatch(/tente de novo/);
    expect(erroDaVoz("qualquer-outro")).toMatch(/Escreva/);
  });
});
