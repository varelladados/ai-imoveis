// Contato do imóvel (nucleo/contato.ts): fictício não tem botão; real tem anúncio ou WhatsApp.
import { describe, expect, it } from "vitest";
import { contatoDoImovel } from "../nucleo/contato";
import type { Imovel } from "../nucleo/tipos";
import seed from "../dados/seed/imoveis.json";

const base = seed as unknown as Imovel[];

describe("contato do imóvel", () => {
  it("nenhum dos 300 imóveis fictícios tem botão de contato", () => {
    expect(base.length).toBeGreaterThan(0);
    for (const i of base) expect(contatoDoImovel(i, "oi")).toEqual({ tipo: "nenhum" });
  });
  it("imóvel de fonte real com link abre o anúncio original", () => {
    expect(contatoDoImovel({ fonte: "privada", url: "https://exemplo.com/anuncio/1", whatsapp: "5561900000000" }, "oi"))
      .toEqual({ tipo: "anuncio", href: "https://exemplo.com/anuncio/1" });
  });
  it("imóvel de fonte real sem link abre o WhatsApp com a mensagem", () => {
    const c = contatoDoImovel({ fonte: "privada", whatsapp: "55 (61) 90000-0000" } as any, "Olá, tudo bem?");
    expect(c).toEqual({ tipo: "whatsapp", href: "https://wa.me/5561900000000?text=Ol%C3%A1%2C%20tudo%20bem%3F" });
  });
  it("sem link e sem número completo, nenhum botão", () => {
    expect(contatoDoImovel({ fonte: "privada", whatsapp: "" } as any, "oi")).toEqual({ tipo: "nenhum" });
    expect(contatoDoImovel({ fonte: "privada", whatsapp: "6190000" } as any, "oi")).toEqual({ tipo: "nenhum" });
  });
});
