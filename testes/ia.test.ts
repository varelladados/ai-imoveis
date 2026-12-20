// O caminho com IA de ponta a ponta, sem rede e sem chave: um modelo de mentira responde no lugar do
// de verdade. Prova o encaixe com a biblioteca e a validação; não prova a qualidade do modelo.
import { createAnthropic } from "@ai-sdk/anthropic";
import { MockLanguageModelV4 } from "ai/test";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarInterpretadorIA } from "../nucleo/interpretador/ia";
import { interpretadorPadrao } from "../nucleo/interpretador";
import { perfilVazio, type Memoria } from "../nucleo/tipos";

const op = (o: object) => ({ op: "set", caminho: null, chave: null, valor: null, peso: null, ...o });
const resposta = (o: object) => JSON.stringify({ ops: [], ambiguos: [], fluxo: null, entendeu: true, ...o });
const modelo = (texto: string) => new MockLanguageModelV4({
  doGenerate: async () => ({
    content: [{ type: "text", text: texto }], finishReason: { unified: "stop", raw: undefined }, warnings: [],
    usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } },
  }),
});
const ctx = (memorias: Memoria[] = []) => ({ perfil: perfilVazio(), memorias, aguardando: [] });

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("interpretador com IA (modelo de mentira)", () => {
  it("manda a frase e o prompt versionado, e devolve as operações", async () => {
    const m = modelo(resposta({ ops: [op({ caminho: "intencao", valor: "alugar" }), op({ op: "add", caminho: "localizacao.bairros", valor: "Asa Norte" })] }));
    const r = await criarInterpretadorIA("anthropic", m).interpretar("alugar na asa norte", ctx());
    expect(r.ops).toEqual([{ op: "set", caminho: "intencao", valor: "alugar" }, { op: "add", caminho: "localizacao.bairros", valor: "Asa Norte" }]);
    expect(r.entendeu).toBe(true);
    const enviado = JSON.stringify(m.doGenerateCalls[0].prompt);
    expect(enviado).toContain("alugar na asa norte");
    expect(enviado).toContain("Vicente Pires"); // o vocabulário foi junto
  });

  it("joga fora bairro, campo e atributo que o vocabulário não conhece", async () => {
    const m = modelo(resposta({ ops: [
      op({ op: "add", caminho: "localizacao.bairros", valor: "Bairro Inventado" }),
      op({ caminho: "__proto__.x", valor: "1" }),
      op({ op: "attr", chave: "tem_dragao", valor: true }),
    ] }));
    const r = await criarInterpretadorIA("anthropic", m).interpretar("qualquer coisa", ctx());
    expect(r.ops).toEqual([]);
    expect(r.entendeu).toBe(false);
  });

  it("termo ambíguo vira pergunta, e a memória da pessoa responde no lugar dela", async () => {
    const m = () => modelo(resposta({ ambiguos: ["perto do metrô", "termo que não existe"] }));
    const sem = await criarInterpretadorIA("anthropic", m()).interpretar("perto do metrô", ctx());
    expect(sem.ambiguos.map((a) => a.t)).toEqual(["perto do metrô"]);
    expect(sem.ops).toEqual([{ op: "pendente", termo: "perto do metrô" }]);
    const ops = [{ op: "add" as const, caminho: "localizacao.referencias", valor: { texto: "metrô", raio_m: 800 } }];
    const memoria: Memoria = { termo: "perto do metrô", contexto: "", rotulo: "até 800 m", ops, ocorrencias: 1, confianca: 1, escopo: "usuario", origem: "aprendida" };
    const com = await criarInterpretadorIA("anthropic", m()).interpretar("perto do metrô", ctx([memoria]));
    expect(com.opsMemoria).toEqual(ops);
    expect(com.ambiguos).toEqual([]);
  });

  it("resposta fora do formato é erro, para as regras assumirem", async () => {
    await expect(criarInterpretadorIA("anthropic", modelo("isto não é json")).interpretar("x", ctx())).rejects.toThrow();
    await expect(criarInterpretadorIA("anthropic", modelo('{"ops":"todas"}')).interpretar("x", ctx())).rejects.toThrow();
  });

  it("o pedido à API da Anthropic leva o formato da resposta e nenhum parâmetro de sorteio", async () => {
    let corpo: any;
    const anthropic = createAnthropic({ apiKey: "chave-de-mentira", fetch: async (_u, init) => {
      corpo = JSON.parse(String(init!.body));
      return new Response(JSON.stringify({ id: "m", type: "message", role: "assistant", model: "x", content: [{ type: "text", text: resposta({ fluxo: "recomecar" }) }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }), { headers: { "content-type": "application/json" } });
    } });
    const r = await criarInterpretadorIA("anthropic", anthropic("claude-haiku-5-5")).interpretar("começar de novo", ctx());
    expect(r.fluxo).toBe("recomecar");
    expect(corpo.model).toBe("claude-haiku-5-5");
    expect(corpo).not.toHaveProperty("temperature");
    expect(corpo.max_tokens).toBe(4000);
    expect(corpo.output_config.format.type).toBe("json_schema");
  });

  it("com a IA ligada e falhando, quem responde são as regras", async () => {
    vi.stubEnv("AI_PROVIDER", "gateway"); vi.stubEnv("AI_MODEL", ""); // sem modelo, falha antes de qualquer rede
    const queixa = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await (await interpretadorPadrao()).interpretar("alugar apartamento na asa norte", ctx());
    expect(r.ops).toContainEqual({ op: "add", caminho: "localizacao.bairros", valor: "Asa Norte" });
    expect(queixa).toHaveBeenCalledOnce();
  });
});
