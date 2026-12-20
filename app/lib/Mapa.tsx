"use client";
// O mapa por bairro. Só carrega quando a pessoa pede: antes disso nada vai para o serviço de mapa.
import { useEffect, useRef, useState } from "react";
import type { Map as MapaLeaflet, LayerGroup } from "leaflet";
import "leaflet/dist/leaflet.css";
import { BLOCOS, type PontoDoMapa } from "@/nucleo/mapa";

const quantos = (n: number) => `${n} ${n === 1 ? "imóvel" : "imóveis"}`;

function Desenho({ pontos, contar, aoEscolher }: { pontos: PontoDoMapa[]; contar: boolean; aoEscolher?: (bairro: string) => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const vivo = useRef<{ L: typeof import("leaflet"); mapa: MapaLeaflet; camada: LayerGroup } | null>(null);
  const escolher = useRef(aoEscolher);
  const clicavel = !!aoEscolher;
  const [pronto, setPronto] = useState(false);
  const [aviso, setAviso] = useState("");
  useEffect(() => { escolher.current = aoEscolher; });

  useEffect(() => {
    let saiu = false;
    import("leaflet").then((m) => {
      if (saiu || !caixa.current) return;
      const L = (m as unknown as { default?: typeof m }).default ?? m;
      const mapa = L.map(caixa.current, { scrollWheelZoom: false, zoomControl: false }).setView([-15.8, -47.93], 11);
      mapa.attributionControl.setPrefix(false);
      L.control.zoom({ zoomInTitle: "Aproximar", zoomOutTitle: "Afastar" }).addTo(mapa);
      L.tileLayer(BLOCOS.url, { maxZoom: BLOCOS.zoom_max, attribution: `<a href="${BLOCOS.credito_url}" target="_blank" rel="noopener noreferrer">${BLOCOS.credito}</a>` })
        .on("tileerror", () => setAviso("Parte do desenho do mapa não carregou. Os números continuam valendo."))
        .addTo(mapa);
      vivo.current = { L, mapa, camada: L.layerGroup().addTo(mapa) };
      setPronto(true);
    }).catch(() => { if (!saiu) setAviso("Não consegui abrir o mapa. Confira a conexão."); });
    return () => { saiu = true; vivo.current?.mapa.remove(); vivo.current = null; };
  }, []);

  useEffect(() => {
    const v = vivo.current;
    if (!pronto || !v) return;
    v.camada.clearLayers();
    for (const p of pontos) {
      const m = v.L.marker([p.lat, p.lon], {
        icon: v.L.divIcon({ className: "mapa-ponto", html: contar ? String(p.n) : "", iconSize: [34, 34] }),
        title: contar ? `${p.bairro}: ${quantos(p.n)}` : p.bairro, interactive: clicavel, keyboard: clicavel,
      });
      if (clicavel) {
        m.on("click", () => escolher.current?.(p.bairro));
        // o Leaflet põe o ponto no caminho do Tab, mas só o clique chega aqui: Enter e espaço são por nossa conta
        m.on("keydown", (e) => { const t = (e as unknown as { originalEvent: KeyboardEvent }).originalEvent; if (t.key === "Enter" || t.key === " ") { t.preventDefault(); escolher.current?.(p.bairro); } });
      }
      m.addTo(v.camada);
      if (clicavel) m.getElement()?.setAttribute("aria-label", `Ver só ${p.bairro}: ${quantos(p.n)}`);
    }
    if (pontos.length === 1) v.mapa.setView([pontos[0].lat, pontos[0].lon], 13, { animate: false });
    else if (pontos.length) v.mapa.fitBounds(pontos.map((p) => [p.lat, p.lon] as [number, number]), { padding: [30, 30], maxZoom: 13, animate: false });
  }, [pontos, pronto, contar, clicavel]);

  return (
    <>
      <div ref={caixa} className="mapa" role="region" aria-label="Mapa por bairro" />
      {aviso && <p className="sub" role="status">{aviso}</p>}
    </>
  );
}

// contar: mostra quantos imóveis há em cada bairro (resultados); sem ele, é o mapa de um imóvel só.
// aoEscolher: sem ele, os pontos não são botões.
export function Mapa({ pontos, semPonto = 0, ficticio, contar = false, aoEscolher }: { pontos: PontoDoMapa[]; semPonto?: number; ficticio: boolean; contar?: boolean; aoEscolher?: (bairro: string) => void }) {
  const [aberto, setAberto] = useState(false);
  if (!pontos.length) return null;
  return (
    <section className="mapa-caixa" aria-label="Mapa">
      <button className="botao claro" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{aberto ? "Fechar o mapa" : "Ver no mapa"}</button>
      {aberto ? (
        <>
          <Desenho pontos={pontos} contar={contar} aoEscolher={aoEscolher} />
          <p className="sub">
            {contar ? "O número é quantos imóveis há no bairro, e fica no centro dele." : "O ponto é o centro do bairro, não o lugar do imóvel."}
            {aoEscolher && " Toque para ver só os de lá."}
            {ficticio && " Os imóveis são fictícios."}
            {semPonto > 0 && ` ${quantos(semPonto)} de bairro sem ponto no mapa.`}
          </p>
        </>
      ) : <p className="sub">O desenho vem do OpenStreetMap, que recebe o IP do aparelho e a região mostrada. A sua busca não vai.</p>}
    </section>
  );
}
