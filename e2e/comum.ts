// O que os testes de ponta a ponta compartilham: o endereço do servidor e o navegador.
// O navegador é o Chrome (ou o Edge) já instalado: o playwright-core não baixa navegador.
import { existsSync } from "node:fs";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";

export const PORTA = 3218;
export const BASE = `http://localhost:${PORTA}`;

const CANDIDATOS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean) as string[];

export async function abrirNavegador(): Promise<Browser> {
  const caminho = CANDIDATOS.find((c) => existsSync(c));
  if (!caminho) throw new Error("Nenhum Chrome ou Edge encontrado. Indique o caminho em CHROME_PATH.");
  return chromium.launch({ executablePath: caminho, headless: true, args: ["--disable-gpu", "--no-first-run", "--no-default-browser-check"] });
}

// Celular por padrão: é o tamanho para o qual o app foi desenhado.
export async function novoContexto(b: Browser, opcoes: { escuro?: boolean; largura?: number; sw?: boolean } = {}): Promise<BrowserContext> {
  return b.newContext({
    baseURL: BASE,
    viewport: { width: opcoes.largura ?? 390, height: 844 },
    colorScheme: opcoes.escuro ? "dark" : "light",
    locale: "pt-BR",
    serviceWorkers: opcoes.sw ? "allow" : "block", // só o teste do PWA liga o service worker
  });
}

// Junta os erros do console e das páginas; o teste confere no fim que não houve nenhum.
export function vigiarErros(p: Page): string[] {
  const erros: string[] = [];
  p.on("pageerror", (e) => erros.push(`pageerror: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error") erros.push(`console: ${m.text()}`); });
  return erros;
}

// Os pedidos que saem a partir de agora. Fica de fora só o que o Next pede sozinho para adiantar a
// página de um link que entrou na tela (cabeçalho next-router-prefetch): a hora em que sai varia.
export function anotarPedidos(p: Page): string[] {
  const pedidos: string[] = [];
  p.on("request", (r) => { if (!r.headers()["next-router-prefetch"]) pedidos.push(`${r.method()} ${r.url()}`); });
  return pedidos;
}

// Nada pode passar da largura da tela (a página nunca rola para o lado).
export async function larguraExcedente(p: Page): Promise<number> {
  return p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}
