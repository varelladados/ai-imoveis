// Refaz as capturas de tela que o manifesto mostra na hora de instalar (public/capturas/).
// Só imóveis fictícios: o servidor dos testes usa sempre o seed, nunca a fonte privada.
// Rode `npm run capturas` quando uma dessas telas mudar de aparência; os nomes e tamanhos estão em
// app/manifest.ts e `testes/manifesto.test.ts` confere que batem.
import { mkdirSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import sharp from "sharp";
import type { Browser, Page } from "playwright-core";
import { abrirNavegador, BASE, vigiarErros } from "./comum";

const PASTA = "public/capturas";
let b: Browser;
beforeAll(async () => { mkdirSync(PASTA, { recursive: true }); b = await abrirNavegador(); });
afterAll(async () => { await b?.close(); });

async function conversa(p: Page) {
  await p.goto("/");
  await expect.poll(() => p.locator(".fala.app").count(), { timeout: 30_000 }).toBeGreaterThan(0);
  await p.getByLabel("Sua mensagem").fill("quero alugar apê 2 quartos até 4 mil em águas claras");
  await p.getByLabel("Enviar").click();
  await p.locator(".fala.eu", { hasText: "águas claras" }).waitFor();
  await expect.poll(() => p.locator(".digitando").count(), { timeout: 30_000 }).toBe(0);
  await expect.poll(() => p.locator(".fala.app").count()).toBeGreaterThan(1);
}

// a conversa rola até o fim; volta para o pedido aparecer logo abaixo do topo
async function conversaDoPedido(p: Page) {
  await conversa(p);
  await p.waitForLoadState("networkidle");
  const topo = () => p.locator(".fala.eu").first().evaluate((e) => {
    window.scrollBy({ top: e.getBoundingClientRect().top - 76, behavior: "instant" });
    return Math.round(e.getBoundingClientRect().top);
  });
  await expect.poll(topo).toBeGreaterThanOrEqual(76); // nunca cortado pelo topo
}

async function resultados(p: Page) {
  await conversa(p); // a lista sai do pedido da conversa, como no uso de verdade
  await p.goto("/resultados");
  await expect.poll(() => p.locator("h1").innerText(), { timeout: 30_000 }).toMatch(/^\d+ imóve/);
}

const abrir = (rota: string) => async (p: Page) => { await p.goto(rota); };

const TELAS: { nome: string; larga?: boolean; preparar: (p: Page) => Promise<void> }[] = [
  { nome: "conversa", preparar: conversaDoPedido },
  { nome: "resultados", preparar: resultados },
  { nome: "imovel", preparar: abrir("/imovel/F0005") },
  { nome: "trilha", preparar: abrir("/financiamento/trilha") },
  { nome: "conversa-larga", larga: true, preparar: conversaDoPedido },
  { nome: "resultados-larga", larga: true, preparar: resultados },
];

for (const t of TELAS) {
  it(t.nome, async () => {
    const ctx = await b.newContext({
      baseURL: BASE, locale: "pt-BR", colorScheme: "light", reducedMotion: "reduce", serviceWorkers: "block",
      viewport: t.larga ? { width: 1280, height: 800 } : { width: 390, height: 844 },
      deviceScaleFactor: t.larga ? 1 : 2,
    });
    const p = await ctx.newPage();
    const erros = vigiarErros(p);
    await t.preparar(p);
    await p.waitForLoadState("networkidle");
    await p.evaluate(() => document.fonts.ready);
    await sharp(await p.screenshot()).png({ palette: true, compressionLevel: 9 }).toFile(`${PASTA}/${t.nome}.png`);
    expect(erros).toEqual([]);
    await ctx.close();
  });
}
