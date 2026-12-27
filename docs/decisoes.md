# Decisões

Uma linha por decisão, da mais antiga para a mais nova. Não se apaga linha; decisão revista ganha linha nova.

| Data | Decisão | Quem | Por quê |
|---|---|---|---|
| 2026-11-19 | Projeto novo, B2C, em vez de acoplar ao `ohubimob` | dono | o `ohubimob` é o portal B2B do corretor |
| 2026-11-19 | Repositório público | dono | pedido do dono |
| 2026-11-19 | Três MVPs em vez de um | dono | um precisa sair no mesmo dia |
| 2026-11-19 | MVP 1 sem IA paga: interpretador por regras, pronto para Claude API e Vercel AI Gateway | dono | sem chave no dia |
| 2026-11-19 | Publicação na Vercel, link público | dono | abrir e instalar no celular |
| 2026-11-19 | A IA propõe, o determinístico decide: máquina de estados controla o fluxo; IA só interpreta e redige | briefing | a IA nunca inventa imóvel nem escolhe o caminho |
| 2026-11-19 | Supabase entra no MVP 2, não no MVP 1 | dono aprovou o plano | hoje não prova nada sobre a conversa |
| 2026-11-19 | Site público só com imóveis fictícios; anúncios reais coletados de portais ficam em `dados/privado/`, fora do git | dono aprovou o plano | repositório público e briefing "sem scraping" |
| 2026-11-19 | Atributos do imóvel em JSON, sem tabela mestre | dono aprovou o plano | os filtros dinâmicos leem o que existe nos resultados |
| 2026-11-19 | Plano dos três MVPs aprovado; trabalho em `C:\Central\ai-imoveis` | dono | "segue no C:\Central\ai-imoveis e começa o MVP 1" |
| 2026-11-19 | A ficha só muda por operações (`set`, `add`, `attr`, `rmattr`, `limpar`), vindas do interpretador ou de um chip | construção | um caminho só para regras, IA, chat e filtros; tudo validado por schema |
| 2026-11-19 | Templates num arquivo só (`config/templates/templates.json`), não um arquivo por combinação | construção | seis templates curtos; mais fácil de comparar e editar |
| 2026-11-19 | IA pela AI SDK (`ai` + `@ai-sdk/anthropic`), que atende Claude API direta e Vercel AI Gateway com o mesmo código | construção | o dono pediu as duas opções prontas |
| 2026-11-19 | Atributo obrigatório que o anúncio não informa não passa no filtro; desejável não informado vira etiqueta "não informa" | construção | o app não promete o que o anúncio não diz |
| 2026-11-19 | Fonte privada ligada por `AI_FONTE_PRIVADA=1` e lida de `dados/privado/imoveis.json` | construção | os anúncios reais ficam só no computador do dono |
| 2026-11-20 | MVP 1 publicado na Vercel (time `mr-brinks`, plano Hobby), endereço https://ai-imoveis.vercel.app, deploy automático a cada push na `master` | dono | "Sim, publica" |
| 2026-11-20 | Deploy feito pela CLI da Vercel, com `npx.cmd`; `.vercelignore` impede `dados/privado/` de subir | construção | a conexão MCP da Vercel não ganhou acesso ao time, mesmo após duas aprovações; o PowerShell bloqueia `npx.ps1` |
| 2026-12-12 | "Quanto vale": faixa = 1º a 3º quartil do R$/m² de comparáveis do mesmo tipo e bairro, área de 70% a 140% e quartos ±1, nunca mais estreita que ±8% da mediana; com menos de 3 comparáveis, "Não sei" | construção | escolha da IA: faixa larga e "não sei" em vez de chute, como pede a S03; os números são para rever com as 5 opiniões à mão |
| 2026-12-12 | Nome, CRECI e WhatsApp do corretor do "Quanto vale" vêm do ambiente (`QV_NOME`, `QV_CRECI`, `QV_WHATSAPP`), nunca do repositório | construção | o repositório é público |
| 2026-12-12 | Contato do "Quanto vale" pelo WhatsApp do proprietário com mensagem pronta; a página não guarda nada | dono | item 13 das pendências do plano de oportunidades do trem imoveis, 10/12 |
| 2026-12-12 | Protótipo `/quanto-vale` publicado, ainda sobre o seed fictício | dono | "Sim, publica" |
| 2026-12-16 | O comparável do "Quanto vale" não devolve o código do imóvel | construção | a tela não usa; com anúncio real, o código levaria ao anúncio |
| 2026-12-19 | Pergunta de refino: ganho em bits contando "não informa", preferidos do template com peso 1,25 | construção | escolhida por medição simulada entre oito fórmulas; sobra menos imóvel com quase o mesmo número de perguntas; rever com uso real |
| 2026-12-19 | Histórico de conversas só no aparelho, 20 no máximo; "Nova busca" passa a guardar em vez de apagar | construção | mesmo lugar dos favoritos, sem conta nem envio novo; quem quiser sumir com uma busca apaga na lista |
| 2026-12-19 | Prompt é arquivo por versão, com sha256 no registro; versão registrada não muda | construção | dá para comparar e voltar atrás sem mexer no código, e mudança acidental quebra o teste |
| 2026-12-19 | Tag de vibe é deduzida dos dados do anúncio, entra como "seria bom" e sempre diz o motivo | construção | mesma regra de não prometer o que o anúncio não diz; por isso "silencioso" ficou de fora |
| 2026-12-19 | Buscas salvas só no aparelho, 10 no máximo; cheia, recusa a nova em vez de apagar uma antiga; a comparação só zera quando a pessoa toca em "Já vi" | construção | a pessoa salvou de propósito, então nada some sozinho; aviso com o app fechado espera a conta |
| 2026-12-19 | A oficina do dicionário não grava no repositório: entrega o arquivo para trocar, testar e commitar; no site público a rota responde 404 | construção | sem login, uma tela que grava seria porta aberta; assim toda mudança passa pelos testes e pelo diff |
| 2026-12-19 | O pedido de visita conta o que a pessoa procura, mas nunca o orçamento, e mostra o texto antes de abrir o WhatsApp | construção | dizer ao anunciante até quanto ela paga pesa contra ela na negociação |
| 2026-12-19 | Mapa por centro de bairro, nunca por imóvel; Leaflet com blocos do OpenStreetMap, carregados só quando a pessoa toca em "Ver no mapa" | construção | endereço fictício no mapa enganaria; o serviço dos blocos vê o IP, então a pessoa escolhe |
| 2026-12-19 | Ditado pelo navegador, com aviso antes do primeiro uso; o texto vai para o campo e quem envia é a pessoa | construção | o navegador pode mandar o áudio para a empresa dele; o app não recebe nem guarda áudio |
| 2026-12-19 | Número que o anúncio não traz é vazio (`null`), diferente de zero; o total do mês diz o que ficou de fora e não ganha "abaixo do teto" | construção | "não informa" virava "não tem"; mesma regra de não prometer o que o anúncio não diz |
| 2026-12-27 | Tag do anunciante vem do texto livre: o app propõe, mostra o trecho e só vale o que ele confirmar | dono | "Dê prosseguimento em todas as sessões usando opções recomendadas" (pedido geral; era a recomendada) |
