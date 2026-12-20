// Ditado na conversa: junta o que o navegador ouviu ao que já estava escrito e explica os erros.
// O reconhecimento é do próprio navegador (Web Speech API); a tela é app/lib/Ditado.tsx.

export function juntarFala(antes: string, ouvido: string): string {
  const a = antes.trimEnd(), o = ouvido.trim().replace(/\s+/g, " ");
  return a && o ? `${a} ${o}` : a || o;
}

// null = não é problema: a pessoa parou ou fechou
export function erroDaVoz(codigo: string): string | null {
  switch (codigo) {
    case "aborted": return null;
    case "no-speech": return "Não ouvi nada. Toque no microfone e tente de novo.";
    case "not-allowed": case "service-not-allowed": return "O microfone está bloqueado para este site. Libere nas permissões do navegador ou escreva.";
    case "audio-capture": return "Não achei um microfone neste aparelho.";
    case "network": return "O ditado do navegador precisa de internet. Escreva ou tente de novo.";
    default: return "O ditado não funcionou neste navegador. Escreva a mensagem.";
  }
}
