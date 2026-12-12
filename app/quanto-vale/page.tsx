import type { Metadata } from "next";
import { fontePadrao } from "@/nucleo/fontes";
import { bairrosComVenda } from "@/nucleo/opiniao";
import { QuantoVale } from "./QuantoVale";

export const metadata: Metadata = {
  title: "Quanto vale o seu imóvel? · AÍ! Imóveis",
  description: "Uma opinião de mercado na hora, a partir de imóveis parecidos à venda. Não é laudo.",
};

// Nome, CRECI e WhatsApp do corretor vêm do ambiente (painel da Vercel ou .env.local), nunca do
// repositório, que é público. Sem eles, a página mostra que falta configurar.
const soDigitos = (s?: string) => (s ?? "").replace(/\D/g, "");

export default async function Pagina() {
  const fonte = await fontePadrao();
  const corretor = {
    nome: (process.env.QV_NOME ?? "").trim(),
    creci: (process.env.QV_CRECI ?? "").trim(),
    whatsapp: soDigitos(process.env.QV_WHATSAPP),
  };
  return <QuantoVale bairros={bairrosComVenda(await fonte.todos())} ficticio={fonte.id === "seed"} corretor={corretor} />;
}
