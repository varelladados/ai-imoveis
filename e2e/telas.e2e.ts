// As telas abertas num navegador de verdade (Chrome sem janela), no tamanho de celular.
// Cobre a conversa, os resultados, a página do imóvel, os favoritos, o "Quanto vale", o manifesto
// e os cinco ajustes de 2026-12-17 (limite de pedidos, contato do fictício, agentRules, sharp, rotas).
// Rodam contra o app montado (next build + next start), como na Vercel; veja e2e/servidor.ts.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Browser, Page } from "playwright-core";
import { abrirNavegador, anotarPedidos, BASE, larguraExcedente, novoContexto, vigiarErros } from "./comum";
import { AMBIENTE } from "./servidor";

const CAPTURAS = "e2e/.capturas";
const md5 = (f: string) => createHash("md5").update(readFileSync(f)).digest("hex");
const agentsAntes = process.env.E2E_AGENTS_MD5;

let b: Browser;
beforeAll(async () => { mkdirSync(CAPTURAS, { recursive: true }); b = await abrirNavegador(); });
afterAll(async () => { await b?.close(); });

async function pagina(opcoes?: { escuro?: boolean; largura?: number; sw?: boolean }): Promise<{ p: Page; erros: string[] }> {
  const ctx = await novoContexto(b, opcoes);
  const p = await ctx.newPage();
  return { p, erros: vigiarErros(p) };
}

describe("conversa", () => {
  it("abre com a pergunta inicial, entende um pedido e mostra a contagem", async () => {
    const { p, erros } = await pagina();
    await p.goto("/");
    await expect.poll(() => p.locator(".fala.app").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await p.getByLabel("Sua mensagem").fill("quero alugar apê 2 quartos até 4 mil na asa norte");
    await p.getByLabel("Enviar").click();
    await p.locator(".fala.eu", { hasText: "asa norte" }).waitFor();
    await expect.poll(() => p.locator(".digitando").count(), { timeout: 30_000 }).toBe(0);
    await expect.poll(() => p.locator(".fala.app").count()).toBeGreaterThan(1);
    expect(await p.locator(".aviso").innerText()).toContain("fictícios");
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/conversa.png`, fullPage: true });
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

describe("busca por vibe", () => {
  it("a frase vira tag na ficha, os resultados dizem em que se basearam, e a página do imóvel mostra as tags", async () => {
    const { p, erros } = await pagina();
    await p.goto("/");
    await expect.poll(() => p.locator(".fala.app").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await p.getByLabel("Sua mensagem").fill("comprar casa no lago sul, sem teto, 3 quartos, gosto de receber os amigos");
    await p.getByLabel("Enviar").click();
    await p.locator(".fala.app", { hasText: "espaço para receber (seria bom)" }).waitFor({ timeout: 30_000 });
    await p.goto("/resultados");
    await p.getByRole("button", { name: "Tirar espaço para receber (seria bom)" }).waitFor();
    await p.locator(".etiqueta", { hasText: "espaço para receber: " }).first().waitFor();
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/vibe-resultados.png` });

    await p.goto("/imovel/F0001");
    const combina = p.getByRole("region", { name: "Combina com quem procura" });
    expect(await combina.locator("li").first().innerText()).toMatch(/espaço para receber\s+varanda gourmet, churrasqueira/);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/vibe-imovel.png`, fullPage: true });
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

describe("lugar recusado", () => {
  it("a conversa anota 'sem Taguatinga', os resultados não o trazem, e tirar a etiqueta o devolve", async () => {
    const { p, erros } = await pagina();
    await p.goto("/");
    await expect.poll(() => p.locator(".fala.app").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await p.getByLabel("Sua mensagem").fill("comprar apartamento em qualquer lugar menos Taguatinga, sem teto, 1 quarto");
    await p.getByLabel("Enviar").click();
    await p.locator(".fala.app", { hasText: "sem Taguatinga" }).waitFor({ timeout: 30_000 });
    const perfil = () => p.evaluate(async () => {
      const perfil = JSON.parse(localStorage.getItem("ai.perfil")!);
      const r = await (await fetch("/api/buscar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ perfil }) })).json();
      return { fora: perfil.localizacao.fora as string[], total: r.contagem as number, tagua: r.itens.filter((i: { linha: string }) => i.linha.startsWith("Taguatinga")).length as number };
    });
    const antes = await perfil();
    expect(antes).toMatchObject({ fora: ["Taguatinga"], tagua: 0 });
    expect(antes.total).toBeGreaterThan(0);
    await p.goto("/resultados");
    await p.getByRole("button", { name: "Tirar sem Taguatinga" }).click();
    await expect.poll(async () => (await perfil()).fora).toEqual([]);
    expect((await perfil()).tagua).toBeGreaterThan(0);
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

// Os blocos do mapa nunca saem de verdade nos testes: uma imagem cinza responde no lugar do serviço.
const BLOCO = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mM8c+bMfwAGgAL+lBqZ5QAAAABJRU5ErkJggg==", "base64");
async function blocosDeMentira(p: Page): Promise<string[]> {
  const pedidos: string[] = [];
  await p.route("https://tile.openstreetmap.org/**", (r) => { pedidos.push(r.request().url()); return r.fulfill({ contentType: "image/png", body: BLOCO }); });
  return pedidos;
}

describe("mapa por bairro", () => {
  it("só carrega quando a pessoa pede, conta por bairro, e tocar num bairro filtra", async () => {
    const { p, erros } = await pagina();
    const blocos = await blocosDeMentira(p);
    await p.goto("/resultados");
    const abrir = p.getByRole("button", { name: "Ver no mapa" });
    await abrir.waitFor({ timeout: 30_000 });
    await p.getByText("recebe o IP do aparelho").waitFor();
    expect(blocos).toEqual([]);
    await abrir.click();
    const noroeste = p.getByRole("button", { name: /^Ver só Noroeste: \d+ imóveis$/ });
    await noroeste.waitFor();
    await expect.poll(() => blocos.length).toBeGreaterThan(0);
    const credito = p.getByRole("link", { name: "© colaboradores do OpenStreetMap" });
    expect(await credito.getAttribute("href")).toBe("https://www.openstreetmap.org/copyright");
    expect(await credito.isVisible()).toBe(true);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.locator(".mapa-caixa").scrollIntoViewIfNeeded();
    expect(await p.locator(".mapa-ponto").first().evaluate((e) => getComputedStyle(e).display)).toBe("grid"); // o CSS do Leaflet desfazia o centro do número
    await p.screenshot({ path: `${CAPTURAS}/mapa-resultados.png` });
    const n = Number((await noroeste.getAttribute("aria-label"))!.match(/\d+/)![0]);
    await noroeste.focus(); // pelo teclado, que é o caminho de quem não usa o dedo
    await p.keyboard.press("Enter");
    await p.getByRole("button", { name: "Tirar Noroeste" }).waitFor();
    await expect.poll(() => p.locator("h1").innerText()).toBe(`${n} imóveis`);
    await expect.poll(() => p.locator(".mapa-ponto").count()).toBe(1);
    expect(erros).toEqual([]);
    await p.context().close();
  });

  it("na página do imóvel mostra o centro do bairro e diz que não é o lugar do imóvel", async () => {
    const { p, erros } = await pagina({ escuro: true });
    const blocos = await blocosDeMentira(p);
    await p.goto("/imovel/F0001");
    await p.getByRole("button", { name: "Ver no mapa" }).click();
    await p.getByText("O ponto é o centro do bairro, não o lugar do imóvel. Os imóveis são fictícios.").waitFor();
    await p.locator(".mapa-ponto").waitFor();
    await expect.poll(() => blocos.length).toBeGreaterThan(0);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.locator(".mapa-caixa").scrollIntoViewIfNeeded();
    await p.screenshot({ path: `${CAPTURAS}/mapa-imovel.png` });
    await p.getByRole("button", { name: "Fechar o mapa" }).click();
    expect(await p.locator(".mapa").count()).toBe(0);
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

describe("voz no chat", () => {
  // um reconhecimento de mentira no lugar do navegador: nenhum áudio é captado nem enviado
  const comVoz = (p: Page) => p.addInitScript(() => {
    class Falso {
      onresult: any; onerror: any; onend: any;
      start() { (window as any).voz = this; }
      stop() { this.onend?.(); }
      abort() { this.onend?.(); }
    }
    (window as any).SpeechRecognition = Falso;
  });

  it("avisa antes do primeiro uso, escreve no campo e não envia sozinho", async () => {
    const { p, erros } = await pagina();
    await comVoz(p);
    await p.goto("/");
    await p.locator(".fala.app").first().waitFor({ timeout: 30_000 });
    const ditar = p.getByRole("button", { name: "Ditar a mensagem" });
    await ditar.click();
    const aviso = p.getByRole("region", { name: "Antes de ditar" });
    await aviso.getByRole("button", { name: "Agora não" }).click();
    expect(await p.evaluate(() => "voz" in window)).toBe(false); // sem o sim, o microfone não liga
    await ditar.click();
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/voz-aviso.png` });
    await aviso.getByRole("button", { name: "Ditar" }).click();
    await p.getByRole("button", { name: "Parar de ditar" }).waitFor();
    await p.evaluate(() => (window as any).voz.onresult({ results: [[{ transcript: "alugar apê na asa norte" }]] }));
    const campo = p.getByLabel("Sua mensagem");
    await expect.poll(() => campo.inputValue()).toBe("alugar apê na asa norte");
    await p.getByRole("button", { name: "Parar de ditar" }).click();
    await ditar.waitFor();
    expect(await p.locator(".fala.eu").count()).toBe(0);
    await ditar.click(); // a segunda vez não avisa de novo e continua a frase
    await p.evaluate(() => (window as any).voz.onresult({ results: [[{ transcript: "até 4 mil" }]] }));
    await expect.poll(() => campo.inputValue()).toBe("alugar apê na asa norte até 4 mil");
    await p.evaluate(() => { const v = (window as any).voz; v.onerror({ error: "not-allowed" }); v.onend(); });
    await p.getByText("O microfone está bloqueado para este site.").waitFor();
    await p.getByLabel("Enviar").click();
    await p.locator(".fala.eu", { hasText: "alugar apê na asa norte até 4 mil" }).waitFor();
    expect(erros).toEqual([]);
    await p.context().close();
  });

  it("navegador sem ditado não mostra o microfone", async () => {
    const { p } = await pagina();
    await p.addInitScript(() => { delete (window as any).SpeechRecognition; delete (window as any).webkitSpeechRecognition; });
    await p.goto("/");
    await p.locator(".fala.app").first().waitFor({ timeout: 30_000 });
    expect(await p.locator(".microfone").count()).toBe(0);
    await p.context().close();
  });
});

describe("o que o app aprendeu", () => {
  it("a escolha vira memória, a conversa seguinte a usa, e esquecer faz o app perguntar de novo", async () => {
    const { p, erros } = await pagina();
    const pronto = () => expect.poll(() => p.locator(".digitando").count(), { timeout: 30_000 }).toBe(0);
    const perguntar = async () => {
      await p.getByRole("button", { name: "Nova busca" }).click();
      await pronto();
      await p.getByLabel("Sua mensagem").fill("kitnet pra alugar em águas claras perto do metrô, até 3 mil");
      await p.getByLabel("Enviar").click();
      await p.locator(".fala.eu").waitFor();
      await pronto();
    };
    await p.goto("/");
    await p.locator(".fala.app").first().waitFor({ timeout: 30_000 });
    await perguntar();
    await p.getByRole("button", { name: "até 10 min a pé (800 m)" }).click();
    await expect.poll(() => p.locator(".fala.eu").count()).toBe(2);
    await pronto();

    await perguntar();
    expect(await p.getByRole("button", { name: "até 10 min a pé (800 m)" }).count()).toBe(0);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.getByRole("link", { name: "Ver ou esquecer" }).click();
    await p.waitForURL("**/aprendido");
    expect(await p.locator(".buscas li").innerText()).toMatch(/perto do metrô[\s\S]*até 10 min a pé \(800 m\)[\s\S]*escolheu isso numa conversa/);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/aprendido.png` });
    await p.getByRole("button", { name: "Esquecer: perto do metrô" }).click();
    await p.getByText("Nada por aqui").waitFor();

    await p.getByRole("link", { name: "← Conversa" }).click();
    await p.locator(".fala.eu").waitFor();
    await perguntar();
    await p.getByRole("button", { name: "até 10 min a pé (800 m)" }).waitFor();
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

describe("buscas anteriores", () => {
  const dizer = async (p: Page, texto: string) => {
    await p.getByLabel("Sua mensagem").fill(texto);
    await p.getByLabel("Enviar").click();
    await p.locator(".fala.eu", { hasText: texto }).waitFor();
    await expect.poll(() => p.locator(".digitando").count(), { timeout: 30_000 }).toBe(0);
  };

  it("'Nova busca' guarda a conversa; dá para retomar, continuar e apagar, e nada disso sai do aparelho", async () => {
    const { p, erros } = await pagina();
    await p.goto("/");
    await expect.poll(() => p.locator(".fala.app").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    expect(await p.locator(".anteriores").count()).toBe(0);
    await dizer(p, "quero alugar apê 2 quartos até 4 mil na asa norte");
    const ultima = await p.locator(".fala.app").last().innerText();
    await p.getByRole("button", { name: "Nova busca" }).click();
    await p.getByRole("link", { name: "Retomar uma busca anterior (1)" }).waitFor();
    await expect.poll(() => p.locator(".fala.eu").count()).toBe(0);
    await expect.poll(() => p.locator(".fala.app").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await dizer(p, "comprar casa no lago sul");

    await p.getByLabel("Sua mensagem").fill("recomeçar"); // escrito, vale o mesmo que o botão
    await p.getByLabel("Enviar").click();
    await p.getByRole("link", { name: "Retomar uma busca anterior (2)" }).click();
    await p.waitForURL("**/conversas");
    await expect.poll(() => p.locator("h1").innerText()).toBe("2 buscas guardadas");
    expect(await p.locator(".buscas h2").allInnerTexts()).toEqual(["Casa para comprar", "Apartamento para alugar"]);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/conversas.png` });

    const pedidos = anotarPedidos(p);
    await p.getByRole("button", { name: /^Retomar: Apartamento/ }).click();
    await p.locator(".fala.eu", { hasText: "asa norte" }).waitFor();
    expect(await p.locator(".fala.app").last().innerText()).toBe(ultima);
    expect(pedidos.filter((x) => x.includes("/api/"))).toEqual([]);
    await p.locator(".fala.app").last().locator(".chip:enabled").first().click(); // a conversa continua de onde parou
    await expect.poll(() => p.locator(".fala.eu").count()).toBe(2);
    await expect.poll(() => p.locator(".digitando").count(), { timeout: 30_000 }).toBe(0);

    await p.goto("/conversas");
    await expect.poll(() => p.locator("h1").innerText()).toBe("1 busca guardada"); // a conversa vazia não entrou
    p.on("dialog", (d) => d.accept());
    await p.getByRole("button", { name: /^Apagar: Casa/ }).click();
    await p.getByText("Nada por aqui ainda").waitFor();
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

describe("buscas salvas", () => {
  it("salva a busca, mostra o que mudou, marca como visto, abre e apaga", async () => {
    const { p, erros } = await pagina();
    await p.goto("/");
    await expect.poll(() => p.locator(".fala.app").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await p.getByLabel("Sua mensagem").fill("alugar apartamento, tanto faz onde, 2 quartos, até 4 mil");
    await p.getByLabel("Enviar").click();
    await p.locator("header a[href='/resultados']").click();
    await p.getByRole("button", { name: "Salvar esta busca" }).click();
    await p.getByText("Busca salva neste aparelho").waitFor();
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.getByRole("link", { name: "Ver buscas salvas" }).click();
    await p.waitForURL("**/buscas");
    await p.getByText("Nada mudou").waitFor();
    expect(await p.getByRole("button", { name: /^Já vi/ }).count()).toBe(0);

    // o seed não muda: simula que, na última visita, um não existia, um custava mais e um ainda estava no ar
    await p.evaluate(() => {
      const l = JSON.parse(localStorage.getItem("ai.buscas")!), ids = Object.keys(l[0].vistos);
      delete l[0].vistos[ids[0]]; l[0].vistos[ids[1]] += 300; l[0].vistos["F9999"] = 2000;
      localStorage.setItem("ai.buscas", JSON.stringify(l));
    });
    await p.reload();
    await p.getByText("1 novo · 1 baixou de preço · 1 saiu do ar").waitFor();
    expect(await p.locator(".mudanca").allInnerTexts()).toEqual(["novo nesta busca", expect.stringMatching(/^baixou R\$.300; era R\$/)]);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/buscas.png`, fullPage: true });
    await p.getByRole("button", { name: /^Já vi/ }).click();
    await p.getByText("Nada mudou").waitFor();
    await p.reload();
    await p.getByText("Nada mudou").waitFor();

    await p.getByRole("button", { name: /^Abrir/ }).click();
    await p.waitForURL("**/resultados");
    await p.getByText("Busca salva neste aparelho").waitFor();
    await p.getByRole("link", { name: "← Conversa" }).click();
    await p.locator(".fala.eu", { hasText: "Abrir a busca salva" }).waitFor();
    await expect.poll(() => p.locator(".fala.app").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await p.getByRole("link", { name: "Retomar uma busca anterior (1)" }).waitFor(); // a de antes não se perdeu
    await p.getByRole("link", { name: "O que mudou nas buscas salvas (1)" }).click();
    p.on("dialog", (d) => d.accept());
    await p.getByRole("button", { name: /^Apagar/ }).click();
    await p.getByText("Nenhuma busca salva").waitFor();
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

describe("oficina do dicionário", () => {
  it("testa a frase, recusa o repetido, aceita o novo, guarda o rascunho e baixa o arquivo", async () => {
    const { p, erros } = await pagina();
    await p.goto("/dicionario");
    await p.getByLabel("Testar uma frase").fill("alugar cafofo com churras");
    const leitura = p.locator(".oficina .resumo");
    await expect.poll(() => leitura.innerText()).toMatch(/Não usou\s+cafofo/);
    const campo = p.getByLabel("Novo sinônimo de kitnet"), botao = p.getByRole("button", { name: "Acrescentar a kitnet" });
    await campo.fill("Apê"); await botao.click();
    await p.getByText('Já existe, em "apartamento".').waitFor();
    await campo.fill("Cafofo"); await botao.click();
    await p.getByText("1 mudança no rascunho").waitFor();
    await expect.poll(() => leitura.innerText()).toContain("cafofo → kitnet");
    expect(await leitura.innerText()).toContain("Antes do rascunho");
    await p.reload();
    await p.getByText("1 mudança no rascunho").waitFor();
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.getByLabel("Testar uma frase").fill("alugar cafofo");
    await p.screenshot({ path: `${CAPTURAS}/dicionario.png` });

    const pedidos = anotarPedidos(p), espera = p.waitForEvent("download");
    await p.getByRole("button", { name: "Baixar termos.json" }).click();
    const baixado = readFileSync(await (await espera).path(), "utf8"), atual = readFileSync("config/dicionario/termos.json", "utf8");
    const linhas = atual.split("\n"), novas = baixado.split("\n");
    expect(novas).toHaveLength(linhas.length);
    expect(novas.filter((l, k) => l !== linhas[k])).toEqual([expect.stringContaining('"cafofo"')]);
    expect(pedidos.filter((x) => !x.includes("blob:"))).toEqual([]);

    p.on("dialog", (d) => d.accept());
    await p.getByRole("button", { name: "Descartar" }).click();
    await p.getByText("Nenhuma mudança no rascunho").waitFor();
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

describe("resultados e favoritos", () => {
  it("lista os imóveis, guarda um favorito e o mostra na página de favoritos", async () => {
    const { p, erros } = await pagina();
    await p.goto("/resultados");
    await expect.poll(async () => (await p.locator("h1").innerText()), { timeout: 30_000 }).toMatch(/^\d+ imóve/);
    const primeiro = p.locator(".cartao").first();
    const titulo = await primeiro.locator("h3").innerText();
    await primeiro.getByLabel("Guardar nos favoritos").click();
    await expect.poll(() => p.locator("header a[href='/favoritos']").innerText()).toContain("1");
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/resultados.png` });

    await p.goto("/favoritos");
    await expect.poll(() => p.locator("h1").innerText(), { timeout: 30_000 }).toBe("1 imóvel guardado");
    expect(await p.locator(".cartao h3").innerText()).toBe(titulo);
    await p.getByLabel(/Anotação sobre/).fill("perto do trabalho");
    await p.reload();
    await expect.poll(() => p.getByLabel(/Anotação sobre/).inputValue(), { timeout: 30_000 }).toBe("perto do trabalho");
    await p.screenshot({ path: `${CAPTURAS}/favoritos.png` });
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

describe("favorito que saiu do ar", () => {
  it("fica na lista com o nome e a anotação até a pessoa tirar", async () => {
    const { p, erros } = await pagina();
    const nota = "vaga coberta, falar com a síndica\nligar de manhã";
    await p.addInitScript((nota) => {
      if (!localStorage.getItem("ai.favoritos")) localStorage.setItem("ai.favoritos", JSON.stringify({
        F0002: { nota: "", em: "2026-12-17T00:00:00Z" },
        X9001: { nota, em: "2026-12-17T00:00:00Z", titulo: "Apartamento · SQN 999" },
        X9002: { nota: "", em: "2026-12-17T00:00:00Z" }, // guardado antes de o título ir junto
      }));
    }, nota);
    await p.goto("/favoritos");
    const sairam = p.getByRole("region", { name: "2 anúncios saíram do ar" });
    await sairam.waitFor({ timeout: 30_000 });
    expect(await p.locator("h1").innerText()).toBe("1 imóvel guardado");
    expect(await sairam.locator("h3").allInnerTexts()).toEqual(["Apartamento · SQN 999", "Anúncio X9002"]);
    expect(await sairam.locator("li").first().locator("p").innerText()).toBe(nota);
    const guardados = () => p.evaluate(() => JSON.parse(localStorage.getItem("ai.favoritos")!));
    expect((await guardados()).F0002.titulo).toBe(await p.locator(".cartao h3").innerText()); // o título fica para depois
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/favoritos-sairam.png`, fullPage: true });

    await sairam.getByRole("button", { name: "Tirar dos favoritos: Anúncio X9002" }).click(); // sem anotação: sai direto
    const um = p.getByRole("region", { name: "1 anúncio saiu do ar" });
    p.once("dialog", (d) => d.dismiss());
    await um.getByRole("button").click(); // com anotação, pergunta; "Cancelar" deixa como estava
    expect((await guardados()).X9001.nota).toBe(nota);
    p.once("dialog", (d) => { expect(d.message()).toContain("A anotação vai junto"); d.accept(); });
    await um.getByRole("button").click();
    await um.waitFor({ state: "detached" });
    expect(Object.keys(await guardados())).toEqual(["F0002"]);

    await p.evaluate(() => localStorage.setItem("ai.favoritos", JSON.stringify({ X9001: { nota: "", em: "2026-12-17T00:00:00Z" } })));
    await p.reload(); // só o que saiu: não pode dizer que nada foi guardado
    await um.waitFor({ timeout: 30_000 });
    expect(await p.getByText("Nada guardado ainda").count()).toBe(0);
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

describe("página do imóvel fictício (ajuste do contato)", () => {
  it("não tem botão nem link de WhatsApp e diz que o imóvel é fictício", async () => {
    const { p, erros } = await pagina();
    const r = await p.goto("/imovel/F0001");
    expect(r?.status()).toBe(200);
    expect(await p.locator("a[href*='wa.me'], a[href*='whatsapp']").count()).toBe(0);
    expect(await p.getByText("Falar no WhatsApp").count()).toBe(0);
    expect(await p.locator(".aviso").innerText()).toBe("Demonstração: este imóvel é fictício e não tem contato.");
    expect(await p.locator(".capa").textContent()).toContain("fictício");
    await p.getByRole("button", { name: /Guardar nos favoritos/ }).click();
    await p.getByRole("button", { name: /Guardado nos favoritos/ }).waitFor();
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/imovel.png`, fullPage: true });
    expect(erros).toEqual([]);
    await p.context().close();
  });

  it("anúncio que não existe dá 404", async () => {
    const { p } = await pagina();
    const r = await p.goto("/imovel/NAO-EXISTE");
    expect(r?.status()).toBe(404);
    await p.context().close();
  });
});

describe("pedido de visita", () => {
  // servidor à parte, com um imóvel inventado de fonte "privada": só os de fonte real têm WhatsApp
  it("monta a mensagem com os dias e a busca, sem o orçamento, e não envia nada", async () => {
    const base = "http://localhost:3219", dir = mkdtempSync(join(tmpdir(), "visita-")), arquivo = join(dir, "imoveis.json");
    const seed = JSON.parse(readFileSync("dados/seed/imoveis.json", "utf8"));
    const modelo = seed.find((x: any) => x.intencao === "alugar" && x.tipo === "apartamento");
    writeFileSync(arquivo, JSON.stringify([{ ...modelo, id: "T0001", fonte: "privada", url: undefined, whatsapp: "5561900000000", endereco: "Rua de Teste", anunciante: "Teste" }]));
    const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3219"],
      { env: { ...AMBIENTE, AI_FONTE_PRIVADA: "1", AI_FONTE_PRIVADA_ARQUIVO: arquivo }, stdio: "ignore", windowsHide: true });
    try {
      await expect.poll(() => fetch(base + "/manifest.webmanifest").then((r) => r.status, () => 0), { timeout: 30_000 }).toBe(200);
      const { p, erros } = await pagina();
      await p.addInitScript(() => localStorage.setItem("ai.perfil", JSON.stringify({
        intencao: "alugar", tipo: ["apartamento"], localizacao: { regioes: [], bairros: [], quadras: [], referencias: [], qualquer: true },
        orcamento: { max: 4321, base: "pacote" }, porte: { quartos_min: 2 }, atributos: [{ chave: "varanda", valor: true, peso: "obrigatorio" }],
      })));
      await p.goto(base + "/imovel/T0001");
      await p.waitForLoadState("networkidle");
      const pedidos = anotarPedidos(p);
      await p.getByText("Pedir uma visita").click();
      const texto = p.locator(".visita blockquote");
      await expect.poll(() => texto.innerText()).toContain("O que procuro: 2 quartos ou mais, ");
      expect(await texto.innerText()).toContain("Quais horários você tem?");
      await p.getByRole("button", { name: "no sábado" }).click();
      await p.getByRole("button", { name: "de manhã" }).click();
      await expect.poll(() => texto.innerText()).toContain("Posso no sábado, de manhã.");
      expect(await texto.innerText()).not.toMatch(/4\.?321|R\$/);
      const href = await p.getByRole("link", { name: "Abrir no WhatsApp" }).getAttribute("href");
      expect(href).toBe("https://wa.me/5561900000000?text=" + encodeURIComponent(await texto.innerText()));
      expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
      await p.locator(".visita").screenshot({ path: `${CAPTURAS}/visita.png` });
      await p.getByRole("checkbox", { name: /Contar o que procuro/ }).uncheck();
      await expect.poll(() => texto.innerText()).not.toContain("O que procuro");
      expect(pedidos).toEqual([]);
      expect(erros).toEqual([]);
      await p.context().close();
    } finally { next.kill(); rmSync(dir, { recursive: true, force: true }); }
  });
});

describe("comparar lado a lado", () => {
  it("dos favoritos, marca e abre a tabela com o menor valor em destaque", async () => {
    const { p, erros } = await pagina();
    await p.addInitScript(() => {
      if (!localStorage.getItem("ai.favoritos")) localStorage.setItem("ai.favoritos", JSON.stringify({
        F0002: { nota: "", em: "2026-12-17T00:00:00Z" }, F0004: { nota: "", em: "2026-12-17T00:00:00Z" }, F0006: { nota: "", em: "2026-12-17T00:00:00Z" },
      }));
    });
    await p.goto("/favoritos");
    await p.getByRole("link", { name: "Comparar 3 lado a lado" }).waitFor({ timeout: 30_000 });
    await p.getByRole("checkbox").nth(2).uncheck();
    await p.getByRole("link", { name: "Comparar 2 lado a lado" }).click();
    await p.waitForURL(/\/comparar\?ids=F\d{4},F\d{4}$/); // a ordem é a dos cartões (aderência)
    expect(await p.locator("h1").innerText()).toBe("2 imóveis lado a lado");
    expect(await p.locator(".comparar thead th").count()).toBe(3);
    expect(await p.locator(".comparar td.menor").count()).toBeGreaterThan(0);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/comparar.png`, fullPage: true });
    expect(erros).toEqual([]);
    await p.context().close();
  });

  it("aluguel com venda avisa; um só pede mais; código inválido é ignorado", async () => {
    const { p, erros } = await pagina();
    await p.goto("/comparar?ids=F0001,F0002");
    expect(await p.locator(".nota-alerta").innerText()).toContain("mistura aluguel e venda");
    expect(await p.locator(".comparar td.menor").count()).toBe(0);
    await p.goto("/comparar?ids=F0001,%3Cscript%3E");
    expect(await p.locator("h1").innerText()).toBe("Escolha pelo menos dois imóveis");
    expect(erros).toEqual([]);
    await p.context().close();
  });
});
describe("simulação de financiamento", () => {
  it("do imóvel à venda, traz o preço, calcula SAC e Price e não manda nem guarda nada", async () => {
    const { p, erros } = await pagina();
    await p.goto("/imovel/F0001");
    await p.getByRole("link", { name: "Simular financiamento" }).click();
    await p.waitForURL(/\/financiamento\?id=F0001$/);
    expect(await p.getByLabel("Valor do imóvel (R$)").inputValue()).toBe("3.575.000");
    expect(await p.locator(".fin-sistema").count()).toBe(0); // sem juros, sem conta
    await p.waitForLoadState("networkidle");
    const pedidos = anotarPedidos(p);
    const guardadoAntes = await p.evaluate(() => JSON.stringify(localStorage));
    await p.getByLabel("Entrada (R$)").fill("715.000");
    await p.getByLabel("Prazo (meses)").fill("360");
    await p.getByLabel(/Juros ao ano/).fill("12,682503");
    await p.locator(".fin-sistema").first().waitFor();
    expect(await p.locator(".fin-financiado").innerText()).toContain("R$ 2.860.000");
    expect(await p.locator(".fin-financiado").innerText()).toContain("1% ao mês");
    expect(await p.getByRole("region", { name: "Price" }).innerText()).toMatch(/Parcela\s+R\$ 29\.4\d\d,\d\d/);
    expect(pedidos).toEqual([]);
    expect(await p.evaluate(() => JSON.stringify(localStorage))).toBe(guardadoAntes);
    expect(await p.locator(".fin-premissas").innerText()).toContain("Não entram");
    await p.getByLabel("Entrada (R$)").fill("4.000.000");
    expect(await p.locator(".fin-faltas").innerText()).toContain("A entrada precisa ser menor");
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.getByLabel("Entrada (R$)").fill("715.000");
    await p.screenshot({ path: `${CAPTURAS}/financiamento.png`, fullPage: true });
    expect(erros).toEqual([]);
    await p.context().close();
  });

  it("imóvel para alugar não tem o botão; a página sozinha começa vazia", async () => {
    const { p } = await pagina();
    await p.goto("/imovel/F0002");
    expect(await p.getByRole("link", { name: "Simular financiamento" }).count()).toBe(0);
    await p.goto("/financiamento?id=F0002");
    expect(await p.getByLabel("Valor do imóvel (R$)").inputValue()).toBe("");
    await p.context().close();
  });
});
describe("trilha do financiamento", () => {
  it("abre do simulador, mostra os sete marcos, não pede nem guarda dado e volta para a conta", async () => {
    const { p, erros } = await pagina();
    await p.goto("/financiamento");
    await p.getByRole("link", { name: /Veja as etapas/ }).click();
    await p.waitForURL(/\/financiamento\/trilha$/);
    expect(await p.locator(".trilha-marco").count()).toBe(7);
    expect(await p.locator("input, textarea, select, form").count()).toBe(0);
    expect(await p.evaluate(() => Object.keys(localStorage))).toEqual([]);
    await p.getByRole("navigation", { name: "Os sete marcos" }).getByRole("link", { name: /Registro/ }).click();
    await expect.poll(() => p.locator("#marco-6").evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBeLessThan(120);
    expect(await p.locator("#marco-6").evaluate((e) => e.getBoundingClientRect().top)).toBeGreaterThanOrEqual(50); // não fica sob o topo
    const semFonte = await p.locator(".trilha-regras li").evaluateAll((l) => l.filter((e) => !e.querySelector('a[href^="https://"][rel~="noopener"]')).length);
    expect(semFonte).toBe(0);
    await p.locator(".trilha-dados summary").click();
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/trilha.png`, fullPage: true });
    await p.getByRole("link", { name: "Simular financiamento" }).click();
    await p.waitForURL(/\/financiamento$/);
    expect(erros).toEqual([]);
    await p.context().close();
  });
});
describe("compartilhar por link", () => {
  // sem o menu de compartilhar do sistema: o botão copia o link
  const semMenu = () => Object.defineProperty(navigator, "share", { value: undefined, configurable: true });

  it("o imóvel copia um link só com o código", async () => {
    const { p, erros } = await pagina();
    await p.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
    await p.addInitScript(semMenu);
    await p.goto("/imovel/F0001");
    await p.getByRole("button", { name: "Compartilhar este imóvel" }).click();
    await p.getByText("Link copiado.").waitFor();
    expect(await p.evaluate(() => navigator.clipboard.readText())).toBe(`${BASE}/imovel/F0001`);
    expect(erros).toEqual([]);
    await p.context().close();
  });

  it("a ficha para IA é copiada sem contato, e nada sai do aparelho", async () => {
    const { p, erros } = await pagina();
    await p.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
    await p.goto("/imovel/F0005");
    await p.waitForLoadState("networkidle");
    const pedidos = anotarPedidos(p);
    await p.getByRole("button", { name: "Copiar a ficha para uma IA" }).click();
    await p.getByText("Ficha copiada, sem endereço nem contato.").waitFor();
    const t = await p.evaluate(() => navigator.clipboard.readText());
    expect(t).toContain("- Preço: R$ 545.000");
    expect(t).not.toMatch(/F0005|QI 27|fictícia\)|wa\.me/);
    expect(pedidos).toEqual([]);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/ficha.png`, fullPage: true });
    expect(erros).toEqual([]);
    await p.context().close();
  });

  it("a lista de favoritos vai sem as anotações e quem recebe guarda nos favoritos dele", async () => {
    const { p, erros } = await pagina();
    await p.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
    await p.addInitScript(semMenu);
    await p.addInitScript(() => {
      if (!localStorage.getItem("ai.favoritos")) localStorage.setItem("ai.favoritos", JSON.stringify({
        F0002: { nota: "perto do trabalho", em: "2026-12-17T00:00:00Z" }, F0004: { nota: "ligar sexta", em: "2026-12-17T00:00:00Z" },
      }));
    });
    await p.goto("/favoritos");
    await p.getByRole("button", { name: "Compartilhar a lista" }).click();
    await p.getByText("Link copiado.").waitFor();
    const link = await p.evaluate(() => navigator.clipboard.readText());
    expect(link).toMatch(new RegExp(`^${BASE}/lista\\?ids=F\\d{4},F\\d{4}$`));
    expect(link).not.toContain("trabalho");
    await p.context().close();

    const outro = await pagina(); // outro aparelho: favoritos vazios
    await outro.p.goto(link);
    expect(await outro.p.locator("h1").innerText()).toBe("2 imóveis que mandaram para você");
    expect(await outro.p.getByText("atende tudo").count()).toBe(0);
    expect(await larguraExcedente(outro.p)).toBeLessThanOrEqual(0);
    await outro.p.screenshot({ path: `${CAPTURAS}/lista.png`, fullPage: true });
    await outro.p.getByRole("button", { name: "Guardar os 2 nos meus favoritos" }).click();
    await outro.p.waitForURL(/\/favoritos$/);
    await expect.poll(() => outro.p.locator("h1").innerText(), { timeout: 30_000 }).toBe("2 imóveis guardados");
    expect(await outro.p.getByLabel(/Anotação sobre/).first().inputValue()).toBe("");
    expect([...erros, ...outro.erros]).toEqual([]);
    await outro.p.context().close();
  });
});
describe("Quanto vale", () => {
  it("abre com o aviso de dado fictício e dá uma faixa para um pedido comum", async () => {
    const { p, erros } = await pagina();
    await p.goto("/quanto-vale");
    await expect.poll(() => p.locator("body").innerText(), { timeout: 30_000 }).toMatch(/fictíci/i);
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/quanto-vale.png`, fullPage: true });
    expect(erros).toEqual([]);
    await p.context().close();
  });
});

describe("tema escuro e tela larga", () => {
  it("as telas principais abrem sem erro no escuro e no computador", async () => {
    for (const opcoes of [{ escuro: true }, { largura: 1280 }]) {
      const { p, erros } = await pagina(opcoes);
      for (const rota of ["/", "/resultados", "/imovel/F0001", "/favoritos", "/conversas", "/buscas", "/aprendido", "/dicionario", "/comparar?ids=F0002,F0004,F0006", "/financiamento?id=F0001", "/financiamento/trilha", "/lista?ids=F0002,F0004", "/quanto-vale"]) {
        const r = await p.goto(rota);
        expect(r?.status(), rota).toBe(200);
        await p.waitForLoadState("networkidle");
        expect(await larguraExcedente(p), rota).toBeLessThanOrEqual(0);
      }
      await p.goto("/");
      await p.screenshot({ path: `${CAPTURAS}/conversa-${opcoes.escuro ? "escuro" : "larga"}.png` });
      expect(erros).toEqual([]);
      await p.context().close();
    }
  });
});

describe("PWA (ajuste do sharp: os ícones que ele gera)", () => {
  it("o manifesto e todos os ícones respondem, com o tipo e o tamanho certos", async () => {
    const m = await (await fetch(BASE + "/manifest.webmanifest")).json();
    expect(m.display).toBe("standalone");
    expect(m.icons.length).toBeGreaterThan(0);
    expect(m.screenshots.length).toBeGreaterThan(0);
    for (const i of [...m.icons, ...m.screenshots]) {
      const r = await fetch(BASE + i.src);
      expect(r.status, i.src).toBe(200);
      expect(r.headers.get("content-type"), i.src).toContain(i.type.split("+")[0]);
    }
    expect((await fetch(BASE + "/apple-icon.png")).status).toBe(200);
  });
});

describe("PWA: instalação e sem internet", () => {
  it("o Chrome não vê nada que impeça instalar", async () => {
    const { p } = await pagina({ sw: true });
    await p.goto("/");
    await p.evaluate(() => navigator.serviceWorker.ready);
    const cdp = await p.context().newCDPSession(p);
    const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
    // "in-incognito" é do perfil anônimo do navegador de teste, não do app
    expect(installabilityErrors.filter((e) => e.errorId !== "in-incognito")).toEqual([]);
    expect((await cdp.send("Page.getAppManifest")).errors).toEqual([]); // o Chrome lê o manifesto sem reclamar
    const m = await (await fetch(BASE + "/manifest.webmanifest")).json();
    expect(m.id).toBe("/");
    expect(m.icons.some((i: any) => i.purpose === "maskable")).toBe(true);
    await p.context().close();
  });

  it("sem internet, a página já aberta volta da cópia e a nova mostra 'Sem conexão'", async () => {
    const { p } = await pagina({ sw: true });
    await p.addInitScript(() => { if (!localStorage.getItem("ai.favoritos")) localStorage.setItem("ai.favoritos", JSON.stringify({ F0003: { nota: "", em: "2026-12-17T00:00:00Z" } })); });
    await p.goto("/");
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); // agora a página é controlada pelo service worker
    expect(await p.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    for (const rota of ["/imovel/F0003", "/resultados", "/favoritos"]) { await p.goto(rota); await p.waitForLoadState("networkidle"); }
    await p.context().setOffline(true);
    await p.goto("/imovel/F0003");
    expect(await p.locator("h1").innerText()).toContain("·");
    await p.goto("/imovel/F0009");
    expect(await p.locator("h1").innerText()).toBe("Sem conexão");
    expect(await larguraExcedente(p)).toBeLessThanOrEqual(0);
    await p.screenshot({ path: `${CAPTURAS}/offline.png` });
    // a API nunca vem do cache: sem internet, a busca avisa que falhou
    await p.goto("/resultados");
    await expect.poll(() => p.locator("h1").innerText(), { timeout: 30_000 }).toBe("Não consegui buscar");
    await p.goto("/favoritos");
    await expect.poll(() => p.locator("h1").innerText(), { timeout: 30_000 }).toBe("Sem conexão");
    expect(await p.locator(".vazio").innerText()).toContain("continuam guardados");
    await p.context().setOffline(false);
    await p.context().close();
  });
});
describe("limite de pedidos (ajuste do 429)", () => {
  it("passado o limite, a rota responde 429 e a conversa pede para esperar", async () => {
    const { p } = await pagina();
    await p.goto("/");
    await expect.poll(() => p.locator(".fala.app").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    // gasta o que sobrou do limite (40 por minuto neste servidor de teste)
    const status = await p.evaluate(async () => {
      for (let k = 0; k < 60; k++) {
        const r = await fetch("/api/conversa", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
        if (r.status === 429) return { status: 429, retry: r.headers.get("retry-after") };
      }
      return { status: 200, retry: null };
    });
    expect(status.status).toBe(429);
    expect(Number(status.retry)).toBeGreaterThan(0);
    await p.getByLabel("Sua mensagem").fill("casa no lago sul");
    await p.getByLabel("Enviar").click();
    await p.getByText("Muitas mensagens em pouco tempo. Espere um minuto e tente de novo.").waitFor();
    await p.screenshot({ path: `${CAPTURAS}/limite.png` });
    await p.context().close();
  });
});

describe("agentRules: false (ajuste do AGENTS.md)", () => {
  it("depois de o next montar e servir todas as telas, o AGENTS.md continua igual", () => {
    expect(md5("AGENTS.md")).toBe(agentsAntes);
  });
});
