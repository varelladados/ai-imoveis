// Pedido de visita: monta a mensagem do WhatsApp. Quem envia é a pessoa, depois de ler o texto na tela.
import { rotuloAtributo } from "./texto";
import type { Imovel, PerfilDeBusca } from "./tipos";

export const DIAS = ["durante a semana", "no sábado", "no domingo"];
export const PERIODOS = ["de manhã", "à tarde", "à noite"];

const juntar = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} ou ${l[l.length - 1]}`);
const mais = (n: number | null | undefined, um: string, varios: string) => (n ? [`${n} ${n > 1 ? varios : um} ou mais`] : []);

// O que a pessoa procura, sem o orçamento: contar ao anunciante até quanto ela paga pesa contra ela.
// Só vale se a busca for do mesmo negócio e tipo deste imóvel; senão, não diz nada sobre ele.
export function resumoParaVisita(p: PerfilDeBusca | null, i: Pick<Imovel, "intencao" | "tipo">): string {
  if (!p || p.intencao !== i.intencao || !p.tipo.includes(i.tipo)) return "";
  const { porte: t } = p;
  return [
    ...mais(t.quartos_min, "quarto", "quartos"), ...mais(t.suites_min, "suíte", "suítes"), ...mais(t.vagas_min, "vaga", "vagas"),
    ...(t.area_min ? [`${t.area_min} m² ou mais`] : []),
    ...p.atributos.filter((a) => a.peso === "obrigatorio").map((a) => rotuloAtributo(a.chave, a.valor)),
  ].join(", ");
}

export function mensagemDeVisita(anuncio: string, dias: string[], periodos: string[], resumo: string): string {
  const quando = [juntar(DIAS.filter((d) => dias.includes(d))), juntar(PERIODOS.filter((d) => periodos.includes(d)))].filter(Boolean).join(", ");
  return [
    `Olá! Vi no AÍ! Imóveis o anúncio ${anuncio} e queria marcar uma visita.`,
    quando ? `Posso ${quando}.` : "Quais horários você tem?",
    resumo && `O que procuro: ${resumo}.`,
  ].filter(Boolean).join("\n");
}
