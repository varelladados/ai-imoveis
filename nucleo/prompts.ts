// Prompts versionados: o texto mora em config/prompts/<nome>.v<N>.md e o registro em prompts.json.
// Só roda no servidor (lê arquivo). Versão registrada não muda: testes/prompts.test.ts confere o sha256.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import bruto from "../config/prompts/prompts.json";

export interface VersaoDePrompt { n: number; arquivo: string; desde: string; mudou: string; sha256: string }
export interface Prompt { para: string; atual: number; variaveis: string[]; versoes: VersaoDePrompt[] }

const { _leia_me, ...registro } = bruto;
export const PROMPTS: Record<string, Prompt> = registro;

const LACUNA = /\{\{(\w+)\}\}/g;

export const impressao = (texto: string) => createHash("sha256").update(texto).digest("hex");
export const lacunas = (texto: string) => [...new Set([...texto.matchAll(LACUNA)].map((m) => m[1]))];

function versaoDe(nome: string, n?: number): VersaoDePrompt {
  const prompt = Object.hasOwn(PROMPTS, nome) ? PROMPTS[nome] : undefined;
  const v = prompt?.versoes.find((x) => x.n === (n ?? prompt.atual));
  if (!v) throw new Error(`prompt sem registro: ${nome}${n ? ` v${n}` : ""}`);
  return v;
}

export const versaoAtual = (nome: string) => `${nome}-v${versaoDe(nome).n}`;

export function textoDoPrompt(nome: string, n?: number): string {
  // o Windows pode gravar CRLF ao baixar do git; a IA e o sha256 veem sempre LF
  return readFileSync(join(process.cwd(), "config", "prompts", versaoDe(nome, n).arquivo), "utf-8").replace(/\r\n/g, "\n").trim();
}

// Troca numa passada só: um valor que contenha "{{...}}" entra como texto, não vira lacuna.
export function montarPrompt(nome: string, valores: Record<string, string>, n?: number): string {
  const v = versaoDe(nome, n);
  return textoDoPrompt(nome, v.n).replace(LACUNA, (_, chave: string) => {
    if (!Object.hasOwn(valores, chave)) throw new Error(`prompt ${nome} v${v.n}: falta o valor de ${chave}`);
    return valores[chave];
  });
}
