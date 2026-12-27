# Pendência — de onde vêm as tags que o anunciante escreve

**Aberta em:** 2026-12-19 · **Trem:** projeto ai-imoveis · **Origem:** item "Perfil de tags por imóvel" do `backlog.md` (ideia `26.11.22-IDE-DIG-010-busca-por-vibe-com-perfil-a9b8`) · **Adiada:** 0 vezes

## O que trava

A ideia deixou em aberto se as tags saem do texto livre do anunciante ou de um formulário. Hoje elas são deduzidas só dos dados do anúncio, e por isso "silencioso" ou "boa vizinhança" não existem. Ampliar depende desta escolha e do cadastro do anunciante, que ainda não existe.

## Decisão

- [x] Texto livre: o anunciante escreve, o app propõe tags e ele confirma (recomendação da IA: menos trabalho para ele, com tag bem definida no fim).
- [ ] Formulário: ele marca as tags numa lista (mais preciso, mais cansativo).
- [ ] Nenhum: seguir só com o que se deduz dos dados.
- [ ] Deixar para depois (conta uma vez a mais).

**Resposta do dono:** "Dê prosseguimento em todas as sessões usando opções recomendadas" (dono, 2026-12-27, na Central). É um pedido geral, que não cita esta pergunta: aplicada a opção recomendada.

## Resolvida em 2026-12-27

Feita a parte que não depende do cadastro do anunciante: `nucleo/tags-anunciante.ts` lê o texto livre e propõe tags, cada uma com a expressão que a motivou, e respeita a negação ("sem área de lazer"). Além das dez tags de `config/vibes.json`, propõe duas que só o anunciante pode afirmar, em `config/tags-anunciante.json`: "silencioso" e "vizinhança boa". Testes em `testes/tags-anunciante.test.ts`.

Nada muda no site: nenhuma tela usa isto ainda. Falta o cadastro do anunciante, onde ele confirma as tags. O cadastro depende de conta (item 1 de `pendencia-ativa-2026-12-19-o-que-trava-os-itens-abertos.md`).
