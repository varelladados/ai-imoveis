// O que o app aprendeu: ler com segurança, trocar, esquecer e voltar a perguntar.
import { describe, expect, it } from "vitest";
import { conversar } from "../nucleo/fluxo/motor";
import { fonteSeed } from "../nucleo/fontes";
import { interpretadorRegras } from "../nucleo/interpretador/regras";
import { aprender, esquecer, lerMemorias, MAX_MEMORIAS, origemDaMemoria, USEI_MEMORIA } from "../nucleo/memorias";
import { estadoInicial, perfilVazio, type Memoria } from "../nucleo/tipos";

const mem = (termo: string, rotulo = "até 10 min a pé (800 m)"): Memoria => ({
  termo, rotulo, contexto: "localizacao", ocorrencias: 1, confianca: 1, escopo: "usuario", origem: "aprendida",
  ops: [{ op: "add", caminho: "localizacao.referencias", valor: { texto: "metrô", raio_m: 800 } }],
});
const perguntar = (memorias: Memoria[]) => conversar(
  { mensagem: "kitnet pra alugar em águas claras perto do metrô, até 3 mil", perfil: perfilVazio(), estado: estadoInicial(), memorias },
  { fonte: fonteSeed(), interpretador: interpretadorRegras },
);

describe("memórias do aparelho", () => {
  it("o estragado fica de fora e o bom continua", () => {
    for (const ruim of [null, undefined, "x", { a: 1 }]) expect(lerMemorias(ruim)).toEqual([]);
    expect(lerMemorias([null, { termo: "centro" }, { ...mem("centro"), ops: [{ op: "apagar" }] }, { ...mem("centro"), origem: "outra" }, mem("perto do metrô")]))
      .toEqual([mem("perto do metrô")]);
  });

  it("nunca passa do teto que a rota aceita, e ficam as mais novas", () => {
    const muitas = Array.from({ length: MAX_MEMORIAS + 5 }, (_, i) => mem(`termo ${i}`));
    expect(lerMemorias(muitas)).toHaveLength(MAX_MEMORIAS);
    expect(aprender(muitas, [mem("novo")]).at(-1)!.termo).toBe("novo");
    expect(aprender(muitas, [mem("novo")])).toHaveLength(MAX_MEMORIAS);
  });

  it("a resposta nova troca a antiga do mesmo termo, sem ligar para acento", () => {
    expect(aprender([mem("perto do metrô"), mem("centro")], [mem("Perto do metro", "até 400 m")]).map((m) => [m.termo, m.rotulo]))
      .toEqual([["centro", "até 10 min a pé (800 m)"], ["Perto do metro", "até 400 m"]]);
  });

  it("esquece só o pedido e diz de onde veio cada uma", () => {
    expect(esquecer([mem("perto do metrô"), mem("centro")], "perto do metro").map((m) => m.termo)).toEqual(["centro"]);
    expect(origemDaMemoria(mem("centro"))).toBe("Você escolheu isso numa conversa.");
  });

  it("com a memória usa e avisa; esquecida, volta a perguntar", async () => {
    const lista = [mem("perto do metrô")];
    const com = await perguntar(lista);
    expect(com.estado.no).not.toBe("AMBIGUIDADE");
    expect(com.blocos.some((b) => b.nota?.includes(USEI_MEMORIA))).toBe(true);
    expect((await perguntar(esquecer(lista, "perto do metrô"))).estado.no).toBe("AMBIGUIDADE");
  });
});
