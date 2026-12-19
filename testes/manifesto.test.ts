// As capturas de tela do manifesto: o arquivo existe, tem o tamanho declarado e cumpre o que o
// Chrome exige para mostrá-las na instalação. As imagens são refeitas por `npm run capturas`.
import { readdirSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";

const capturas = manifest().screenshots ?? [];

describe("capturas de tela do manifesto", () => {
  it("cada arquivo existe e tem o tipo e o tamanho declarados", async () => {
    for (const c of capturas) {
      const m = await sharp(`public${c.src}`).metadata();
      expect(`${m.width}x${m.height}`, c.src).toBe(c.sizes);
      expect(`image/${m.format}`, c.src).toBe(c.type);
      expect(c.label, c.src).toBeTruthy();
    }
  });

  it("cumpre os limites do Chrome: 320 a 3840 px, lado maior até 2,3 vezes o menor, mesma proporção por formato", () => {
    for (const formato of ["narrow", "wide"] as const) {
      const lados = capturas.filter((c) => c.form_factor === formato).map((c) => c.sizes!.split("x").map(Number));
      expect(lados.length, formato).toBeGreaterThan(0);
      expect(lados.length, formato).toBeLessThanOrEqual(formato === "narrow" ? 5 : 8);
      for (const [l, a] of lados) {
        expect(Math.min(l, a)).toBeGreaterThanOrEqual(320);
        expect(Math.max(l, a)).toBeLessThanOrEqual(3840);
        expect(Math.max(l, a) / Math.min(l, a)).toBeLessThanOrEqual(2.3);
        expect(l < a).toBe(formato === "narrow");
      }
      expect(new Set(lados.map(([l, a]) => (l / a).toFixed(3))).size).toBe(1);
    }
  });

  it("não sobra imagem em public/capturas sem estar no manifesto", () => {
    expect(readdirSync("public/capturas").map((f) => `/capturas/${f}`).sort()).toEqual(capturas.map((c) => c.src).sort());
  });
});
