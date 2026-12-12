import { NextResponse } from "next/server";
import { z } from "zod";
import { fontePadrao } from "@/nucleo/fontes";
import { bairrosComVenda, fichaValida, lerDescricao, opinar, type FichaOpiniao } from "@/nucleo/opiniao";

// texto livre e/ou ficha -> opinião de mercado. Não grava nem registra nada do que chega.
const corpo = z.object({
  texto: z.string().max(500).optional(),
  ficha: z.object({ tipo: z.string().nullable(), bairro: z.string().nullable(), area: z.number().nullable(), quartos: z.number().nullable() }).partial().optional(),
});

export async function GET() {
  const fonte = await fontePadrao();
  return NextResponse.json({ bairros: bairrosComVenda(await fonte.todos()), ficticio: fonte.id === "seed" });
}

export async function POST(req: Request) {
  const lido = corpo.safeParse(await req.json().catch(() => null));
  if (!lido.success) return NextResponse.json({ erro: "pedido inválido" }, { status: 400 });
  const doTexto: Partial<FichaOpiniao> = lido.data.texto ? lerDescricao(lido.data.texto) : {};
  const daTela = fichaValida((lido.data.ficha ?? {}) as Partial<FichaOpiniao>);
  // o que a pessoa corrigiu na tela vale mais que o que o texto disse
  const ficha = fichaValida({
    tipo: daTela.tipo ?? doTexto.tipo, bairro: daTela.bairro ?? doTexto.bairro,
    area: daTela.area ?? doTexto.area, quartos: daTela.quartos ?? doTexto.quartos,
  });
  const fonte = await fontePadrao();
  return NextResponse.json({ opiniao: opinar(await fonte.todos(), ficha) }, { headers: { "Cache-Control": "no-store" } });
}
