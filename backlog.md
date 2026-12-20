# Backlog — ai-imoveis

Uma linha por item; `- [ ]` abre, `- [x]` fecha; nunca se apaga linha. O que chega do trem
traz o identificador de origem entre parênteses. **Essencial** marca o que define a versão.
O detalhe de cada MVP está em [prototipo/plano-3-mvps.md](prototipo/plano-3-mvps.md).

**O que espera o dono** está em [pendencias/](pendencias/): a publicação do ramo `pronto-para-publicar` e as escolhas que travam os itens abertos abaixo.

## Agora

- [x] Dizer em `AGENTS.md` e `LEIA-ME.md` o que este projeto é, para quem, e como se sabe que está pronto (origem: `26.11.19-PRO-DIG-001-ai-imoveis-plano-mvps-b878`)
- [x] Decidir o que do `prototipo/` vira código vivo e o que fica como história: tudo em `prototipo/` é história; o código nasce nas pastas descritas em `etapa-0-arquitetura.md`
- [x] **Essencial** Ok do dono no plano e na etapa 0 (2026-11-19)

## MVP 1: a conversa funciona (0.2.0)

- [x] **Essencial** Projeto base Next.js + TypeScript, com testes
- [x] **Essencial** Schema da ficha de busca e validação (`nucleo/perfil/`)
- [x] **Essencial** Seed de 300 imóveis fictícios gerado por script
- [x] **Essencial** `PropertySource` com fonte do seed e encaixe para fonte privada fora do git
- [x] **Essencial** Templates de busca: aluguel e compra de apartamento, casa e kitnet
- [x] **Essencial** Motor de fluxo (máquina de estados) com testes da árvore e do critério de parada
- [x] **Essencial** Dicionário de ~150 termos do DF
- [x] **Essencial** Interpretador por regras; implementações `anthropic` e `gateway` escritas e desligadas
- [ ] Instalar `ai` e `@ai-sdk/anthropic` e testar a IA com chave real (o registro do npm não respondeu em 2026-11-19)
- [x] **Essencial** Tela de chat: mensagens, chips, prévia, resumo da ficha
- [x] **Essencial** Resultados: aderência, etiquetas, filtros dinâmicos sincronizados com o chat
- [x] Página do imóvel com valores detalhados e botão de WhatsApp
- [x] Favoritos com anotação e memória de ambiguidade, no aparelho
- [x] Manifesto de PWA
- [x] **Essencial** 10 conversas roteirizadas em teste automático
- [x] Deploy na Vercel: https://ai-imoveis.vercel.app (2026-11-20)
- [x] Conferir as telas no tema claro, em tamanho de celular (2026-11-20); falta um celular de verdade
- [x] Conferir a fonte privada (`AI_FONTE_PRIVADA=1`) rodando local: teste `testes/privada.local.test.ts`, que só roda onde `dados/privado/` existe
- [x] Ícones PNG para instalação no iPhone: `npm run icones` gera 192, 512, 180 e máscara

## MVP 2: o produto completo (0.3.0)

- [ ] Supabase: Postgres, login por e-mail, regras de acesso por papel
- [ ] Papéis de usuário modelados (seis papéis; três com tela)
- [ ] Favoritos e anotações sincronizados
- [ ] Extração e redação com IA por tool use, com validação e reserva por regras
- [x] Prompts em arquivos versionados. Feito e publicado em 2026-12-19 ("Pode publicar", dono). Cada prompt é um `.md` em `config/prompts/`, com lacunas `{{assim}}`, e `prompts.json` registra versão, data, o que mudou e o sha256. Versão registrada não muda: texto novo é arquivo novo, e voltar atrás é trocar `atual`. O v1 é idêntico ao que estava no código. Leitura em `nucleo/prompts.ts`, testes em `testes/prompts.test.ts`. Só vale com a IA ligada, que segue sem teste com chave real
- [ ] Memória por usuário e global, com origem registrada. **A parte do aparelho ficou pronta e publicada em 2026-12-19** ("Pode publicar", dono): a tela `/aprendido` mostra o sentido que a pessoa deu a cada termo ("perto do metrô" = até 800 m) e de onde veio, e deixa esquecer um por um; a conversa liga para ela quando usa uma memória; memória estragada no aparelho fica de fora em vez de travar a conversa. Regra em `nucleo/memorias.ts`, testes em `testes/memorias.test.ts` e 1 de ponta a ponta. Faltam a memória por conta e a global, que dependem do Supabase e do login
- [ ] Tela de admin do dicionário. **A parte que funciona sem login ficou pronta em 2026-12-19, no ramo local `pronto-para-publicar`, ainda não publicada:** `/dicionario` abre só no computador (`npm run dev`, ou `OFICINA_DICIONARIO=1`; no site público responde 404). Testa uma frase, mostra o que o dicionário leu e o que ninguém usou, põe e tira sinônimos num rascunho do navegador e baixa o `termos.json` novo, em que só mudam as linhas mexidas. Regra em `nucleo/oficina.ts`, testes em `testes/oficina.test.ts`. Falta editar no ar, que depende de login e banco; termo novo e tags de vibe ainda se editam nos arquivos
- [ ] LGPD: consentimento e apagar tudo
- [x] Pergunta por ganho de informação, com medição. Feito e publicado em 2026-12-19. O motor já escolhia pela divisão dos resultados; agora conta também os anúncios que não informam, e os preferidos do template pesam 25% a mais (`nucleo/aderencia.ts`). Medição em `nucleo/fluxo/medir.ts` e `testes/pergunta.test.ts`: 14 buscas largas do seed, pessoas simuladas. Sobre a fórmula anterior, sobram 1,1 a 1,7 imóvel a menos (de 24 a 27), com 0,04 a 0,18 pergunta a mais; sobre o sorteio, 8% a 27% menos perguntas. É simulação com imóveis fictícios: rever com uso real, quando houver métricas de funil
- [x] PWA completo: ícones, offline, instalação. Feito em 2026-12-17. Ícones já existiam (192, 512, máscara, SVG, 180 do iPhone). Entraram: service worker (`public/sw.js`, registrado só no app montado), que abre sem internet as páginas já vistas e mostra a tela `/offline` nas outras, nunca guarda `/api`, e guarda os arquivos de `/_next/static` (até 40 páginas); manifesto com `id`, `scope` e atalhos (Favoritos, Quanto vale, Financiamento); favoritos avisam "Sem conexão" em vez de ficar em "Abrindo…". Testes de ponta a ponta: o Chrome não aponta nada que impeça instalar, e sem internet a página vista volta, a nova mostra "Sem conexão" e a busca avisa que falhou. Para tirar o service worker do ar, o próprio `sw.js` diz como
- [ ] PWA: o que ficou de fora em 2026-12-17: capturas de tela no manifesto (o Android mostra a instalação mais rica com elas) e conferir a instalação num Android e num iPhone de verdade. **Capturas feitas e publicadas em 2026-12-19** ("Pode publicar", dono): seis imagens em `public/capturas/` (quatro de celular, duas de computador), só com imóveis fictícios, refeitas por `npm run capturas`; `testes/manifesto.test.ts` confere arquivo, tamanho e limites do Chrome. Falta conferir a instalação nos aparelhos de verdade
- [x] Testes de ponta a ponta no navegador. Feito em 2026-12-17: `npm run e2e` monta o app (`next build` + `next start` na porta 3218, prioridade baixa) e abre as telas no Chrome já instalado, sem janela e sem GPU, pelo `playwright-core` (dependência de desenvolvimento, não baixa navegador). Cobre conversa, resultados, favoritos com anotação, página do imóvel fictício sem WhatsApp, 404, Quanto vale, tema escuro, tela larga, nada passando da largura, manifesto e ícones, o 429 na tela e o `AGENTS.md` intacto. Capturas em `e2e/.capturas/` (fora do git). O `next dev` não serve para isso: com Turbopack, num navegador sem janela, recarrega a página sem parar (`HMR hash mismatch`)
- [ ] Fonte privada visível só para o admin logado

## MVP 3: paridade e dado real (0.4.0)

- [ ] Salvar busca e alertas (e-mail e push). **A parte do aparelho ficou pronta em 2026-12-19, no ramo local `pronto-para-publicar`, ainda não publicada:** "Salvar esta busca" nos resultados guarda até 10 buscas no aparelho, e `/buscas` mostra o que mudou desde a última vez (novo, baixou ou subiu de preço, saiu do ar, não atende mais). "Já vi" zera a comparação. Regra em `nucleo/buscas.ts`, testes em `testes/buscas.test.ts`. Com o seed, que não muda, a tela sempre diz "Nada mudou". Faltam os avisos por e-mail e push, que dependem de conta
- [ ] Mapa: busca e página do imóvel
- [ ] Voz no chat
- [x] Compartilhar imóvel e lista de favoritos. Feito em 2026-12-17: botão "Compartilhar este imóvel" na página do imóvel e "Compartilhar a lista" nos favoritos; usa o menu de compartilhar do celular e, sem ele, copia o link. O link leva só códigos de anúncio (`/imovel/F0001`, `/lista?ids=…`, até 30); anotação, busca e quem mandou não vão. Quem recebe a lista vê os imóveis e guarda um a um ou todos nos favoritos dele. Regra em `nucleo/codigos.ts` (5 testes, que também servem ao comparador e à simulação) e 2 testes de ponta a ponta
- [x] Comparar imóveis lado a lado. Feito em 2026-12-17: nos favoritos, "comparar" em dois a quatro imóveis abre `/comparar?ids=…` (o endereço leva só os códigos dos anúncios); a tabela tem uma linha por característica, destaca o menor preço, custo e R$/m², diz "não informa" no que o anúncio não traz e avisa quando a lista mistura aluguel e venda. Regra em `nucleo/comparar.ts` (6 testes em `testes/comparar.test.ts`) e 2 testes de ponta a ponta
- [x] Histórico de conversas. Feito e publicado em 2026-12-19 ("Pode publicar", dono). "Nova busca" (ou escrever "recomeçar") não apaga mais: guarda a conversa no aparelho, e `/conversas` lista as 20 mais recentes para retomar ou apagar uma a uma. Retomar troca com a conversa de agora, que vai para a lista. "Apagar tudo deste aparelho" leva o histórico junto. Sem conta: não passa de um aparelho para outro (isso fica com o Supabase, no MVP 2). Regra em `nucleo/historico.ts`, 8 testes em `testes/historico.test.ts` e 1 de ponta a ponta
- [x] "Sem teto" dito no meio da frase não era entendido e a conversa perguntava o orçamento de novo. Corrigido e publicado em 2026-12-19 ("Pode publicar", dono): "sem limite de preço", "qualquer valor" e "preço tanto faz" também valem; "sem teto solar" e "sem limite de vagas" não. Dizer "sem teto" tira o valor dito antes. Testes em `testes/nucleo.test.ts`
- [x] "Tanto faz onde" dito no meio da frase não era entendido e a conversa perguntava a região. Corrigido e publicado em 2026-12-19 ("Pode publicar", dono): "qualquer bairro" e "a localização não importa" também valem; "qualquer lugar do Plano Piloto" continua sendo o Plano Piloto. Testes em `testes/nucleo.test.ts`
- [ ] Primeira fonte real pela `PropertySource`
- [x] Simulação de financiamento. Feito em 2026-12-17: `/financiamento` (e o botão "Simular financiamento" na página de imóvel à venda, que traz o preço pelo código do anúncio). Conta só no navegador, SAC e Price lado a lado; os juros são sempre os que a pessoa digita (taxa efetiva ao ano, convertida na mensal equivalente), sem taxa sugerida; nada é enviado nem guardado. As premissas ficam escritas na tela, inclusive o que não entra (seguros, TR, ITBI, registro, tarifas). Regra em `nucleo/financiamento.ts` (7 testes, conferidos com exemplos feitos à mão) e 2 testes de ponta a ponta, que conferem que nenhum pedido sai e nada é gravado enquanto se digita
- [x] Pedido de visita pelo WhatsApp. Feito em 2026-12-19, no ramo local `pronto-para-publicar`, ainda não publicado: "Pedir uma visita" na página do imóvel monta a mensagem com dias, períodos e o que a pessoa procura, mostra o texto e abre o WhatsApp; quem envia é a pessoa. O orçamento nunca entra. Só aparece em imóvel de fonte real com número, então no site de hoje, que é todo fictício, não aparece. Regra em `nucleo/visita.ts`, testes em `testes/visita.test.ts` e 1 de ponta a ponta com um imóvel inventado
- [ ] Métricas de funil

## Depois

- [ ] Entregável 4: profissionais (gestão de imóveis, leads, CRECI, página de imobiliária, agenda de visitas)
- [ ] Entregável 5: anunciante (anunciar por conversa, cruzamento com buscas salvas)
- [ ] Backlog longo: ver [prototipo/benchmark-e-backlog.md](prototipo/benchmark-e-backlog.md)

## Revisão de 2026-11-24

- [x] Operação com caminho fora da ficha (`__proto__`, `constructor`) alcançava `Object.prototype` pela rota `/api/conversa`: `nucleo/perfil/ops.ts` só anda por campo próprio; teste em `testes/nucleo.test.ts`
- [x] "Abrindo os 1." virou "Abrindo o imóvel." quando o resultado é um só
- [x] Resultados: aviso e "Tentar de novo" quando a busca falha, em vez de ficar em "Buscando…"
- [x] `npm run dev` (Next 16) acrescenta um bloco ao `AGENTS.md` a cada execução e deixa o repositório sujo: decidir entre versionar o bloco ou desligar com `agentRules: false` num `next.config`. Feito em 2026-12-17: `next.config.ts` com `agentRules: false`, opção confirmada na documentação do Next 16.4.6 instalado; `next dev` rodou com um agente presente e o `AGENTS.md` ficou intacto
- [x] WhatsApp do seed tem formato de celular válido do DF (`55 61 9xxxx-0000`) e a tela diz que "não pertence a ninguém": trocar por número que não exista ou tirar o botão nos fictícios. Feito em 2026-12-17: o botão saiu dos fictícios (`nucleo/contato.ts`, teste em `testes/contato.test.ts`); a página diz "este imóvel é fictício e não tem contato". O número continua no seed, só não vira link
- [x] `npm run icones` usa `sharp`, que não está no `package.json` (só funciona por vir junto com o `next`): declarar em `devDependencies`. Feito em 2026-12-17: `sharp` `^0.35.5`, a mesma versão que o `next` já instalava
- [x] Limite de pedidos por IP em `/api/conversa` antes de ligar `AI_PROVIDER` com chave paga (hoje a rota é aberta). Feito em 2026-12-17 (`app/lib/limite.ts`, teste em `testes/limite.test.ts`): 30 mensagens por IP por minuto, ajustável por `LIMITE_CONVERSA_POR_MINUTO` (0 desliga); passou disso, 429 e a tela pede para esperar um minuto. **Limite da solução:** a conta fica na memória de cada instância; na Vercel cada instância e cada região contam por si e zeram quando a instância esfria, então o teto real pode ser algumas vezes 30. É freio contra abuso simples, não cota exata; para cota exata, um contador compartilhado (banco ou KV), que é serviço externo
- [ ] `AGENTS.md` e `docs/decisoes.md` dizem "repositório público" e o GitHub confirma (`PUBLIC`): conferir se é isso mesmo que o dono quer hoje
- [x] Testes das rotas `api/conversa` e `api/buscar` (hoje só o núcleo é testado). Feito em 2026-12-17: `testes/rota-conversa-buscar.test.ts` (aceita, recusa, devolve o mesmo que o núcleo)

## Ideias que chegaram do trem

- [x] Trilha do financiamento em sete marcos (da simulação às chaves), página estática sem coletar dado, com os campos que uma boa simulação pede; parente da "Simulação de financiamento" do MVP 3 (`26.11.22-IDE-CON-003-financiamento-sete-marcos-roteiro-191d`, trem imoveis). Feito em 2026-12-19: `/financiamento/trilha` (texto em `nucleo/trilha.ts`), com fonte oficial em cada prazo, taxa ou regra; `testes/trilha.test.ts` recusa número sem fonte. Publicado em 2026-12-19 ("Pode publicar", dono). Regras conferidas em 2026-12-19; rever quando a norma mudar
- [ ] Perfil de tags por imóvel que o anunciante atualiza, com camada de sinônimos e filtro por mapa, como base da busca por vibe (`26.11.22-IDE-DIG-010-busca-por-vibe-com-perfil-a9b8`, trem imoveis). **Camada de sinônimos feita e publicada em 2026-12-19** ("Pode publicar", dono): dez tags em `config/vibes.json` ("espaço para receber", "luz do sol"…), com sinônimos e com os dados do anúncio que sustentam cada uma. Entram como "seria bom" (ordenam, não escondem), a etiqueta e a página do imóvel dizem por quê, e o que o anúncio não informa aparece como não informado. Regra em `nucleo/vibes.ts`, testes em `testes/vibes.test.ts` e 1 de ponta a ponta. Os sinônimos e limites são escolha da IA: rever com uso real. Faltam as tags do anunciante (ver `pendencias/pendencia-ativa-2026-12-19-origem-das-tags-do-imovel.md`) e o mapa
- [ ] Base de imóveis exposta a um assistente de IA, com confirmação humana (funcionalidade vista no mercado; `26.12.09-IDE-DIG-005-base-de-imoveis-exposta-a-d4cb`, trem imoveis)
- [ ] Busca de imóveis dentro de assistentes de IA de terceiros (funcionalidade vista no mercado; `26.12.09-IDE-DIG-007-busca-de-imoveis-dentro-de-f1f7`, trem imoveis)
- [x] Exportar a ficha do imóvel como contexto para IA, sem dado pessoal (funcionalidade vista no mercado; `26.12.09-IDE-DIG-014-exportar-a-ficha-do-imovel-f12d`, trem imoveis). Feito e publicado em 2026-12-19 ("Pode publicar", dono): botão "Copiar a ficha para uma IA" na página do imóvel (`nucleo/ficha.ts`); leva bairro, valores e características e deixa de fora anunciante, telefone, link, código, endereço e a descrição, que é texto livre. Nada é enviado: a pessoa cola onde quiser. Um imóvel por vez; a carteira inteira ficou de fora

## "Quanto vale meu imóvel?" (S03 do plano de oportunidades do trem imoveis)

- [x] **Protótipo `/quanto-vale`, parte 1** (2026-12-12; sessão prevista para 28/12 no plano A do trem): o proprietário descreve o imóvel em texto livre, o interpretador por regras vira isso em tipo, bairro, área e quartos, a tela deixa corrigir, e `nucleo/opiniao.ts` dá a faixa de preço pedido por comparáveis (mesmo tipo e bairro, área de 70% a 140%, quartos ±1; mediana do R$/m², faixa do 1º ao 3º quartil, nunca mais estreita que ±8%). Com menos de 3 comparáveis, diz "Não sei" e convida a conversar. Mostra até 5 comparáveis sem endereço, quadra nem anunciante. Texto "opinião de mercado, não é laudo (NBR 14.653)". Não grava nada. Rota `api/quanto-vale`; testes em `testes/opiniao.test.ts` (10). Conferido no navegador, no computador; **não publicado**.
- [ ] **Configurar o corretor na Vercel** (`QV_NOME`, `QV_CRECI`, `QV_WHATSAPP`, ver `env.exemplo`): nome e CRECI aparecem no rodapé e o número liga o botão "Quero conversar pelo WhatsApp". Ficam fora do repositório, que é público. Quem preenche é o dono. A página é gerada na publicação: depois de preencher, é preciso publicar de novo (Redeploy no painel).
- [x] **Publicar o `/quanto-vale`** (push na `master` = deploy): decisão do dono. Enquanto a fonte for o seed, a página avisa que os imóveis são fictícios. **No ar em 2026-12-12:** https://ai-imoveis.vercel.app/quanto-vale, conferida a página e a rota `api/quanto-vale` (mesma faixa do computador). O dono disse "Sim, publica"; o commit já tinha subido antes, junto com o envio de outra sessão (`2ca69da`, publicado pela Vercel às 09:28), e pode ter ido ao ar antes do ok. `next build` local passou.
- [x] **Parte 2, testes da rota `api/quanto-vale`** (2026-12-14; sessão prevista para 04/01): `testes/rota-quanto-vale.test.ts`, 11 testes. O `GET` devolve só os bairros e o aviso de dado fictício; o `POST` dá a mesma opinião que o núcleo, não fica em cache, deixa a ficha corrigida valer mais que o texto, responde "falta dado" a pedido vazio, ignora valor absurdo, recusa com 400 o que não é pedido (texto acima de 500 caracteres, tipo errado, corpo que não é JSON) e nunca devolve endereço, anunciante, telefone nem descrição; cada comparável traz só tipo, bairro, área, quartos, preço e o código. Entrou o `vitest.config.ts` com o atalho `@/`. 54 testes passam, `tsc` e `next build` também. **Enviado em 2026-12-14** com o ok do dono ("Sim, envia"; commit `8365aa8`, publicado pela Vercel às 17:09 UTC). Conferido no ar: a página abre com o aviso de dado fictício, o `GET` lista os bairros, o `POST` dá a mesma faixa do computador com `Cache-Control: no-store` e só os 7 campos por comparável, e pedido inválido recebe 400.
- [ ] **Parte 2, conferir a faixa contra as 5 opiniões feitas à mão pelo dono** (plano: até 08/01) e rever os critérios (área de 70% a 140%, folga de 8%).
- [x] Antes do dado real (18/01): o comparável devolve o código do imóvel (`id`). No seed é fictício; com anúncio real, decidir se o código sai da resposta. **Saiu em 2026-12-16:** a tela não usava o código. Publicado em 2026-12-19.
- [x] **Publicar a retirada do código** (juntar o ramo `quanto-vale-sem-id` na `master` = deploy): decisão do dono. **Enviado em 2026-12-19** com o ok do dono ("Sim, publica"). Antes do envio: 90 testes de unidade e 17 de ponta a ponta.
- [ ] **Fonte do dado real: ainda não existe uma que sirva** (levantado em 2026-12-16). Índice público: não achei tabela aberta de preço por m² por bairro do DF. O informe do FipeZAP traz dez zonas de Brasília, só R$/m² médio de anúncio, e diz que a Fipe não divulga tabela por bairro; mostrar esses números na página pede autorização (fipezap@fipe.org.br). Média de zona também não substitui comparável: com menos de 3 parecidos a resposta continua "Não sei".
- [ ] **Dado real (plano: 18/01):** comparáveis da carteira só de imóveis com autorização, numa fonte privada que chegue à Vercel sem passar pelo git (hoje `dados/privado/` só existe no computador), e índice público da região como referência quando faltar comparável. No seed fictício a página já dá faixa em só 42% dos imóveis à venda perguntados como se fossem do proprietário; com a carteira real, menos.
