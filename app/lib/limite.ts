// Limite de pedidos por IP, em memória, sem serviço externo.
// Janela fixa: cada IP pode fazer `max` pedidos a cada `janelaMs`; passou disso, a rota responde 429.
// Limite desta solução: a memória é de cada instância do servidor. Na Vercel, cada instância
// (e cada região) conta por si e zera quando a instância esfria, então o teto real pode ser
// algumas vezes o configurado. Serve de freio contra abuso simples; não é cota exata.

export interface Limitador { permitir(chave: string, agora?: number): { ok: true } | { ok: false; esperarS: number } }

export function criarLimitador(max: number, janelaMs: number, maxChaves = 10_000): Limitador {
  const contas = new Map<string, { inicio: number; n: number }>();
  return {
    permitir(chave, agora = Date.now()) {
      let c = contas.get(chave);
      if (!c || agora - c.inicio >= janelaMs) {
        if (!c && contas.size >= maxChaves) {         // memória limitada: tira as janelas vencidas
          for (const [k, v] of contas) if (agora - v.inicio >= janelaMs) contas.delete(k);
          if (contas.size >= maxChaves) contas.delete(contas.keys().next().value as string);
        }
        c = { inicio: agora, n: 0 }; contas.set(chave, c);
      }
      c.n++;
      if (c.n <= max) return { ok: true };
      return { ok: false, esperarS: Math.max(1, Math.ceil((c.inicio + janelaMs - agora) / 1000)) };
    },
  };
}

// O IP de quem pede: na Vercel vem em x-forwarded-for (o primeiro da lista é o cliente).
export function ipDe(req: Request): string {
  const encaminhado = req.headers.get("x-forwarded-for");
  if (encaminhado) return encaminhado.split(",")[0].trim() || "desconhecido";
  return req.headers.get("x-real-ip")?.trim() || "desconhecido";
}

// O limite da conversa: LIMITE_CONVERSA_POR_MINUTO no ambiente (padrão 30; 0 desliga).
export function limiteDaConversa(): number {
  const bruto = process.env.LIMITE_CONVERSA_POR_MINUTO;
  if (bruto === undefined || bruto.trim() === "") return 30;
  const v = Number(bruto);
  return Number.isFinite(v) && v >= 0 ? Math.floor(v) : 30;
}
