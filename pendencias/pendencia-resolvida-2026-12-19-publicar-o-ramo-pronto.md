# Pendência — publicar o ramo `pronto-para-publicar`

**Aberta em:** 2026-12-19 · **Trem:** projeto ai-imoveis · **Origem:** itens "Salvar busca", "Tela de admin do dicionário", "Pedido de visita", "Mapa", "Voz no chat" e conserto do importador, do `backlog.md` · **Adiada:** 0 vezes

## O que trava

O envio da `master` atualiza o site e deixa o código no repositório público, e isso só sai com o ok do dono. O ramo existe só no computador (`C:\Central\projetos\ativos\018-ai-imoveis`), junta seis partes e passou em todos os testes em 2026-12-19 (322 de unidade e 29 de tela, com o site montado):

1. **Buscas salvas:** muda o site (`/buscas` e o botão nos resultados).
2. **Oficina do dicionário:** no site responde 404; só abre no computador.
3. **Pedido de visita:** no site não aparece, porque os imóveis são fictícios e não têm contato.
4. **Mapa por bairro:** muda o site (botão "Ver no mapa" nos resultados e na página do imóvel). Quem toca no botão mostra o IP ao OpenStreetMap; antes do toque, nada é pedido. O ponto é o centro do bairro, nunca o imóvel.
5. **Ditado na conversa:** muda o site (microfone ao lado do campo). Avisa antes do primeiro uso que o navegador pode mandar o áudio para a empresa dele. Não foi testado com voz de verdade.
6. **Dado que falta aparece como "não informa":** quase não se vê no site, porque os imóveis fictícios trazem tudo; conserta a fonte privada. Vão junto os pacotes da IA, que segue desligada, o `vitest` novo, que não vai para o site, e o documento do que falta para ter conta e banco.

## O que fazer

Com o "sim": no `backlog.md`, trocar "ainda não publicada" por publicada nos itens (busca no arquivo por "ainda não publicad") e commitar; `git checkout master`, `git merge --ff-only pronto-para-publicar`, `git push`. Depois conferir no ar `/`, `/resultados` e `/buscas` (200) e `/dicionario` (404), abrir o mapa e ditar uma frase num celular. Para publicar sem o mapa ou sem o ditado, desfazer antes o commit dele com `git revert` (`c360899` para o mapa, `56557af` para o ditado) e rodar os testes. Testado: o do mapa sai limpo; o do ditado dá conflito só em `e2e/telas.e2e.ts`, onde basta apagar o bloco "voz no chat". Os ramos `salvar-busca` e `oficina-dicionario` já estão contidos neste.

## Decisão

- [x] Publicar tudo (recomendação da IA).
- [ ] Publicar tudo, menos o mapa.
- [ ] Publicar tudo, menos o ditado.
- [ ] Publicar tudo, menos o mapa e o ditado.
- [ ] Publicar só as buscas salvas (ramo `salvar-busca`).
- [ ] Deixar para depois (conta uma vez a mais).

**Resposta do dono:** "Pode publicar o AI Imóveis", em 2026-12-27. Publicado tudo.

## Resolvida em 2026-12-27

Publicado tudo, inclusive o mapa e o ditado: a `master` avançou até o ramo e foi enviada. Antes do envio, 322 testes de unidade e 29 de tela passaram. Falta o dono abrir o mapa e ditar uma frase num celular.
