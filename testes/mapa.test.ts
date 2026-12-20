// O mapa por bairro: só centro de bairro, contagem certa e nada de endereço.
import { describe, expect, it } from "vitest";
import config from "../config/mapa.json";
import { filtrar } from "../nucleo/aderencia";
import { ENTRADAS } from "../nucleo/dicionario";
import { fonteSeed } from "../nucleo/fontes";
import { opsSoEsteBairro, pontosDoMapa } from "../nucleo/mapa";
import { aplicarOps } from "../nucleo/perfil/ops";
import { perfilVazio } from "../nucleo/tipos";
import { POST as buscar } from "../app/api/buscar/route";

const seed = await fonteSeed().todos();

describe("mapa por bairro", () => {
  it("todo bairro do dicionário e do seed tem centro, dentro do DF", () => {
    const bairros = new Set([...ENTRADAS.filter((e) => e.k === "bairro").map((e) => e.val as string), ...seed.map((i) => i.bairro)]);
    for (const b of bairros) expect(Object.keys(config.bairros)).toContain(b);
    for (const [b, [lat, lon]] of Object.entries(config.bairros)) {
      expect(lat, b).toBeGreaterThan(-16.06); expect(lat, b).toBeLessThan(-15.5);
      expect(lon, b).toBeGreaterThan(-48.3); expect(lon, b).toBeLessThan(-47.3);
    }
  });

  it("um ponto por bairro, do mais cheio para o mais vazio; bairro sem centro é contado à parte", () => {
    const r = pontosDoMapa([{ bairro: "Guará" }, { bairro: "Asa Sul" }, { bairro: "Guará" }, { bairro: "Bairro Inventado" }, { bairro: "constructor" }]);
    expect(r.pontos.map((p) => [p.bairro, p.n])).toEqual([["Guará", 2], ["Asa Sul", 1]]);
    expect(r.semPonto).toBe(2);
    expect(pontosDoMapa([])).toEqual({ pontos: [], semPonto: 0 });
  });

  it("tocar num bairro deixa exatamente os imóveis que o número dizia", () => {
    const largo = aplicarOps(perfilVazio(), [{ op: "set", caminho: "intencao", valor: "alugar" }, { op: "add", caminho: "localizacao.regioes", valor: "Plano Piloto" }]);
    const { pontos } = pontosDoMapa(filtrar(seed, largo));
    expect(pontos.length).toBeGreaterThan(2);
    for (const p of pontos) {
      const so = filtrar(seed, aplicarOps(largo, opsSoEsteBairro(p.bairro)));
      expect(so.length, p.bairro).toBe(p.n);
      expect(new Set(so.map((i) => i.bairro))).toEqual(new Set([p.bairro]));
    }
  });

  it("a rota de busca manda os pontos, sem endereço nem código de imóvel", async () => {
    const r = await buscar(new Request("http://x/api/buscar", { method: "POST", body: JSON.stringify({}) }));
    const { mapa, contagem } = await r.json();
    expect(mapa.pontos.reduce((s: number, p: any) => s + p.n, 0) + mapa.semPonto).toBe(contagem);
    expect(mapa.ficticio).toBe(true);
    expect(Object.keys(mapa.pontos[0]).sort()).toEqual(["bairro", "lat", "lon", "n"]);
  });

  it("os blocos são do OpenStreetMap, por https e com o crédito que a licença pede", () => {
    expect(config.blocos.url).toBe("https://tile.openstreetmap.org/{z}/{x}/{y}.png");
    expect(config.blocos.credito).toContain("OpenStreetMap");
    expect(config.blocos.credito_url).toBe("https://www.openstreetmap.org/copyright");
  });
});
