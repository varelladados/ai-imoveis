# Pendência — publicar o ramo `pronto-para-publicar`

**Aberta em:** 2026-12-19 · **Trem:** projeto ai-imoveis · **Origem:** itens "Salvar busca", "Tela de admin do dicionário" e "Pedido de visita" do `backlog.md` · **Adiada:** 0 vezes

## O que trava

O envio da `master` atualiza o site e deixa o código no repositório público, e isso só sai com o ok do dono. O ramo existe só no computador (`C:\Central\ai-imoveis`), junta três partes e passou em todos os testes de unidade e de tela:

1. **Buscas salvas:** muda o site (`/buscas` e o botão nos resultados).
2. **Oficina do dicionário:** no site responde 404; só abre no computador.
3. **Pedido de visita:** no site não aparece, porque os imóveis são fictícios e não têm contato.

## O que fazer

Com o "sim": no `backlog.md`, trocar "ainda não publicada" por publicada nos três itens e commitar; `git checkout master`, `git merge --ff-only pronto-para-publicar`, `git push`. Depois conferir no ar `/`, `/resultados` e `/buscas` (200) e `/dicionario` (404). Os ramos `salvar-busca` e `oficina-dicionario` já estão contidos neste.

## Decisão

- [ ] Publicar as três partes (recomendação da IA).
- [ ] Publicar só as buscas salvas (ramo `salvar-busca`).
- [ ] Deixar para depois (conta uma vez a mais).

**Resposta do dono:**
