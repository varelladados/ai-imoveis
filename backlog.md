# Backlog — ai-imoveis

Uma linha por item; `- [ ]` abre, `- [x]` fecha; nunca se apaga linha. O que chega do trem
traz o identificador de origem entre parênteses. **Essencial** marca o que define a versão.
O detalhe de cada MVP está em [prototipo/plano-3-mvps.md](prototipo/plano-3-mvps.md).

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
- [ ] Prompts em arquivos versionados
- [ ] Memória por usuário e global, com origem registrada
- [ ] Tela de admin do dicionário
- [ ] LGPD: consentimento e apagar tudo
- [ ] Pergunta por ganho de informação, com medição
- [ ] PWA completo: ícones, offline, instalação
- [ ] Testes de ponta a ponta no navegador
- [ ] Fonte privada visível só para o admin logado

## MVP 3: paridade e dado real (0.4.0)

- [ ] Salvar busca e alertas (e-mail e push)
- [ ] Mapa: busca e página do imóvel
- [ ] Voz no chat
- [ ] Compartilhar imóvel e lista de favoritos
- [ ] Comparar imóveis lado a lado
- [ ] Histórico de conversas
- [ ] Primeira fonte real pela `PropertySource`
- [ ] Simulação de financiamento
- [ ] Pedido de visita pelo WhatsApp
- [ ] Métricas de funil

## Depois

- [ ] Entregável 4: profissionais (gestão de imóveis, leads, CRECI, página de imobiliária, agenda de visitas)
- [ ] Entregável 5: anunciante (anunciar por conversa, cruzamento com buscas salvas)
- [ ] Backlog longo: ver [prototipo/benchmark-e-backlog.md](prototipo/benchmark-e-backlog.md)

## Revisão de 2026-11-24

- [x] Operação com caminho fora da ficha (`__proto__`, `constructor`) alcançava `Object.prototype` pela rota `/api/conversa`: `nucleo/perfil/ops.ts` só anda por campo próprio; teste em `testes/nucleo.test.ts`
- [x] "Abrindo os 1." virou "Abrindo o imóvel." quando o resultado é um só
- [x] Resultados: aviso e "Tentar de novo" quando a busca falha, em vez de ficar em "Buscando…"
- [ ] `npm run dev` (Next 16) acrescenta um bloco ao `AGENTS.md` a cada execução e deixa o repositório sujo: decidir entre versionar o bloco ou desligar com `agentRules: false` num `next.config`
- [ ] WhatsApp do seed tem formato de celular válido do DF (`55 61 9xxxx-0000`) e a tela diz que "não pertence a ninguém": trocar por número que não exista ou tirar o botão nos fictícios
- [ ] `npm run icones` usa `sharp`, que não está no `package.json` (só funciona por vir junto com o `next`): declarar em `devDependencies`
- [ ] Limite de pedidos por IP em `/api/conversa` antes de ligar `AI_PROVIDER` com chave paga (hoje a rota é aberta)
- [ ] `AGENTS.md` e `docs/decisoes.md` dizem "repositório público" e o GitHub confirma (`PUBLIC`): conferir se é isso mesmo que o dono quer hoje
- [ ] Testes das rotas `api/conversa` e `api/buscar` (hoje só o núcleo é testado)

## Ideias que chegaram do trem

- [ ] Trilha do financiamento em sete marcos (da simulação às chaves), página estática sem coletar dado, com os campos que uma boa simulação pede; parente da "Simulação de financiamento" do MVP 3 (`26.11.22-IDE-CON-003-financiamento-sete-marcos-roteiro-191d`, trem imoveis)
- [ ] Perfil de tags por imóvel que o anunciante atualiza, com camada de sinônimos e filtro por mapa, como base da busca por vibe (`26.11.22-IDE-DIG-010-busca-por-vibe-com-perfil-a9b8`, trem imoveis)
