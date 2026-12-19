// A ficha para colar numa IA (nucleo/ficha.ts): leva as características e nunca dado de alguém.
import { describe, expect, it } from "vitest";
import { fichaParaIA } from "../nucleo/ficha";
import type { Imovel } from "../nucleo/tipos";
import seed from "../dados/seed/imoveis.json";

const base = seed as unknown as Imovel[];

describe("ficha para IA", () => {
  it("traz bairro, valores e características, e diz que o imóvel é fictício", () => {
    const t = fichaParaIA(base.find((i) => i.id === "F0005")!);
    for (const l of ["- Bairro: Guará", "- Tipo: apartamento", "- Para: comprar", "- Preço: R$ 545.000", "- Área: 98 m²", "- Quartos: 3"]) expect(t).toContain(l);
    expect(t).toContain("Imóvel fictício");
    expect(t).toContain("não suponha");
  });

  it("em nenhum dos 300 leva anunciante, telefone, endereço, descrição nem código", () => {
    for (const i of base) {
      const t = fichaParaIA(i);
      for (const fora of [i.anunciante, i.whatsapp, i.endereco, i.descricao, i.id]) expect(t, i.id).not.toContain(fora);
      expect(t, i.id).not.toMatch(/undefined|null|NaN|\[object/);
    }
  });

  it("de fonte real, não leva link nem atributo que o app não conhece", () => {
    const t = fichaParaIA({
      ...base[0], fonte: "privada", url: "https://exemplo.com/anuncio/1", descricao: "Falar com Fulano, 61 90000-0000",
      atributos: { piscina: true, observacao: "chave com Fulano", constructor: "Fulano" },
    });
    expect(t).toContain("- Piscina: sim");
    expect(t).not.toMatch(/exemplo\.com|Fulano|90000|fictício/);
  });
});
