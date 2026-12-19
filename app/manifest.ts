import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "AÍ! Imóveis",
    short_name: "AÍ! Imóveis",
    description: "Seu buscador definitivo de imóveis.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f5ef",
    theme_color: "#0e6b4f",
    lang: "pt-BR",
    dir: "ltr",
    categories: ["lifestyle", "utilities"],
    shortcuts: [
      { name: "Favoritos", url: "/favoritos", icons: [{ src: "/icone-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "Quanto vale meu imóvel?", short_name: "Quanto vale", url: "/quanto-vale", icons: [{ src: "/icone-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "Simular financiamento", short_name: "Financiamento", url: "/financiamento", icons: [{ src: "/icone-192.png", sizes: "192x192", type: "image/png" }] },
    ],
    // o que a tela de instalação mostra; refeitas por `npm run capturas`, só com imóveis fictícios
    screenshots: [
      { src: "/capturas/conversa.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "Conte o imóvel que procura, do seu jeito" },
      { src: "/capturas/resultados.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "Veja os que mais combinam com o pedido (exemplo com imóveis fictícios)" },
      { src: "/capturas/imovel.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "Todos os valores na página do imóvel (exemplo fictício)" },
      { src: "/capturas/trilha.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "O financiamento, da simulação às chaves" },
      { src: "/capturas/conversa-larga.png", sizes: "1280x800", type: "image/png", form_factor: "wide", label: "A conversa no computador" },
      { src: "/capturas/resultados-larga.png", sizes: "1280x800", type: "image/png", form_factor: "wide", label: "Os resultados no computador (exemplo com imóveis fictícios)" },
    ],
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icone.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icone-mascara-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icone-mascara.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
