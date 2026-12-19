// Trilha do financiamento em sete marcos: só texto. Toda regra com prazo, taxa, limite ou
// obrigação fica em `regras` e aponta a fonte oficial; o que não tem fonte não entra como regra.
// `fazer` é orientação prática, sem número. Os testes (testes/trilha.test.ts) cobram isso.
// Ao rever as fontes, atualize CONFERIDO_EM.

export const CONFERIDO_EM = "19/12/2026";

export const FONTES = {
  caixa: { nome: "Caixa: passo a passo do financiamento (PDF)", url: "https://www.caixa.gov.br/Downloads/habitacao-documentos-gerais/passos_indexadores_amortizacao.pdf" },
  caixaFaq: { nome: "Caixa: perguntas frequentes", url: "https://www.caixa.gov.br/voce/habitacao/financiamento/perguntas-frequentes/Paginas/default.aspx" },
  cet: { nome: "Resolução CMN 4.881/2020 (Custo Efetivo Total)", url: "https://www.bcb.gov.br/content/estabilidadefinanceira/especialnor/Resolu%C3%A7%C3%A3o4881.pdf" },
  credito: { nome: "Resolução CMN 4.676/2018, texto atualizado", url: "https://normativos.bcb.gov.br/Lists/Normativos/Attachments/50628/Res_4676_v17_L.pdf" },
  fgts: { nome: "FGTS: compra de imóvel novo ou usado", url: "https://www.fgts.gov.br/Paginas/subpaginas/aquisicao_imovel_novo_usado.aspx" },
  alienacao: { nome: "Lei 9.514/1997 (alienação fiduciária)", url: "https://www.planalto.gov.br/ccivil_03/leis/l9514.htm" },
  registros: { nome: "Lei 6.015/1973 (registros públicos)", url: "https://www.planalto.gov.br/ccivil_03/leis/l6015compilada.htm" },
  civil: { nome: "Código Civil", url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm" },
  itbi: { nome: "Lei distrital 3.830/2006 (ITBI no DF)", url: "https://www.sinj.df.gov.br/sinj/Norma/54485/Lei_3830_14_03_2006.html" },
  itbiDecreto: { nome: "Decreto distrital 27.576/2006 (regulamento do ITBI)", url: "https://www.sinj.df.gov.br/sinj/Norma/54200/Decreto_27576_28_12_2006.html" },
} as const;
export type IdFonte = keyof typeof FONTES;

export interface Regra { texto: string; fonte: IdFonte; onde?: string }
export interface Marco { nome: string; resumo: string; fazer: string[]; regras: Regra[] }

export const MARCOS: Marco[] = [
  {
    nome: "Simulação",
    resumo: "Descobrir quanto dá para financiar e se a parcela cabe no mês.",
    fazer: [
      "Simule em mais de um banco, com os mesmos dados, para poder comparar.",
      "Compare o Custo Efetivo Total (CET), não só a taxa de juros.",
      "Separe dinheiro para o que vem além da entrada: avaliação, imposto e cartório.",
    ],
    regras: [
      { texto: "O banco tem de informar o CET e mostrar a conta antes de você contratar. Ele junta juros, tarifas, tributos, seguros e outras despesas da operação.", fonte: "cet", onde: "arts. 3º e 7º" },
      { texto: "O financiamento para comprar imóvel residencial vai até 80% do valor de avaliação, ou até 90% quando a tabela é SAC ou Sacre. É teto: o banco pode financiar menos.", fonte: "credito", onde: "arts. 1º-A e 6º" },
      { texto: "No Sistema Financeiro da Habitação (SFH), o imóvel pode ser avaliado em até R$ 2.250.000 e o custo efetivo máximo é de 12% ao ano, sem contar os seguros obrigatórios e algumas tarifas.", fonte: "credito", onde: "art. 13" },
      { texto: "O resultado da simulação pode mudar na hora de contratar.", fonte: "caixa", onde: "passo 01" },
    ],
  },
  {
    nome: "Crédito",
    resumo: "O banco confere se você consegue pagar.",
    fazer: [
      "Entregue tudo de uma vez: documentos legíveis, inteiros e dentro da validade.",
      "Confira se estado civil, endereço e renda estão iguais em todos os papéis.",
      "Evite assumir dívida nova enquanto o banco analisa.",
    ],
    regras: [
      { texto: "A análise considera as dívidas que você já tem e as despesas básicas de vida, e usa a maior parcela prevista no contrato.", fonte: "credito", onde: "art. 11" },
      { texto: "Na Caixa, o comprador começa com documento de identidade, comprovante de renda e a última declaração do Imposto de Renda com o recibo. Outros documentos podem ser pedidos.", fonte: "caixa", onde: "passo 02" },
      { texto: "Para usar o FGTS: pelo menos três anos de trabalho sob o regime do FGTS, somando os períodos; nenhum financiamento ativo no SFH; e nenhum outro imóvel residencial na cidade onde mora ou trabalha, nas vizinhas ou na mesma região metropolitana.", fonte: "fgts" },
    ],
  },
  {
    nome: "Imóvel",
    resumo: "O imóvel também passa por aprovação: ele é a garantia do banco.",
    fazer: [
      "Não conte com a compra só porque o seu crédito foi aprovado: são duas análises.",
      "Combine por escrito com o vendedor o que acontece se a avaliação vier abaixo do preço.",
    ],
    regras: [
      { texto: "Quem avalia não pode ter vínculo com a área de crédito do banco.", fonte: "credito", onde: "art. 11" },
      { texto: "O banco pode cobrar pela avaliação, até o custo dela, se você concordar antes e souber o valor máximo. A cobrança pode valer mesmo que você desista. Você tem direito a um extrato do laudo.", fonte: "credito", onde: "art. 8º-A" },
      { texto: "Com FGTS, o imóvel precisa ser residencial, urbano e para você morar. O FGTS somado ao financiamento não passa do menor valor entre o preço e a avaliação.", fonte: "fgts" },
    ],
  },
  {
    nome: "Conformidade",
    resumo: "A conferência dos papéis do imóvel e de quem vende.",
    fazer: [
      "Peça a matrícula atualizada logo no começo e leia quem é o dono e o que está averbado.",
      "Compare a área e a descrição da matrícula com o imóvel que você visitou.",
      "Pergunte por dívidas de IPTU e de condomínio.",
    ],
    regras: [
      { texto: "A avaliação inclui uma análise jurídica: quem é o dono, se ele pode vender e se há ônus ou impedimento.", fonte: "credito", onde: "art. 11-A" },
      { texto: "A Caixa pede a certidão de inteiro teor da matrícula, atualizada, com ônus e ações, além dos documentos do vendedor.", fonte: "caixa", onde: "passo 02" },
    ],
  },
  {
    nome: "Contrato",
    resumo: "Ler, conferir e assinar.",
    fazer: [
      "Peça o contrato antes do dia da assinatura e leia com calma.",
      "Confira nomes, valor, prazo, taxa, CET, tabela (SAC ou Price) e índice de correção.",
      "Mudar valor, comprador ou uso do FGTS nesta altura pode fazer a análise recomeçar.",
    ],
    regras: [
      { texto: "O contrato do financiamento pode ser particular, com efeito de escritura pública.", fonte: "alienacao", onde: "art. 38" },
      { texto: "O contrato tem de trazer o valor da dívida, o prazo, as condições de pagamento, a taxa de juros e os encargos.", fonte: "alienacao", onde: "art. 24" },
      { texto: "A parcela soma amortização, juros, taxa de administração e dois seguros: morte e invalidez permanente, e danos físicos ao imóvel.", fonte: "caixaFaq" },
    ],
  },
  {
    nome: "Registro",
    resumo: "Pagar o imposto e levar o contrato ao cartório de registro de imóveis.",
    fazer: [
      "Confira com o cartório a lista de documentos antes de protocolar.",
      "Se vier nota devolutiva, resolva a exigência logo e avise o banco e o vendedor.",
    ],
    regras: [
      { texto: "O imóvel só passa para o seu nome com o registro. Até lá, o vendedor continua sendo o dono.", fonte: "civil", onde: "art. 1.245" },
      { texto: "No Distrito Federal, o ITBI é de 1% na primeira transmissão de imóvel novo e de 2% nos demais casos.", fonte: "itbi", onde: "art. 9º" },
      { texto: "Para o ITBI do DF, conta como novo o imóvel vendido pela primeira vez em até 5 anos, contados a partir do ano seguinte ao do habite-se. O imóvel em construção por incorporação também entra, se já tiver matrícula própria.", fonte: "itbiDecreto", onde: "art. 9º, § 2º" },
      { texto: "O cartório confere se o imposto foi pago.", fonte: "registros", onde: "art. 289" },
      { texto: "Depois do protocolo, o cartório tem 10 dias úteis para registrar ou devolver com as exigências. Em alguns casos, como documento eletrônico sem pendência, são 5 dias úteis.", fonte: "registros", onde: "arts. 9º e 188" },
      { texto: "Na primeira compra de imóvel para morar financiada pelo SFH, o valor cobrado pelo cartório cai 50%. Peça o desconto.", fonte: "registros", onde: "art. 290" },
      { texto: "A Caixa pede o contrato registrado em até 30 dias depois da assinatura. Em outro banco, veja o prazo no contrato.", fonte: "caixa", onde: "passo 05" },
    ],
  },
  {
    nome: "Liberação",
    resumo: "O vendedor recebe e você pega as chaves.",
    fazer: [
      "Deixe escrito com o vendedor o dia da entrega das chaves.",
      "Vistorie o imóvel antes de receber as chaves.",
      "Guarde o contrato registrado e a matrícula já no seu nome.",
    ],
    regras: [
      { texto: "Na Caixa, o dinheiro vai para o vendedor depois que ela recebe e confere o contrato registrado.", fonte: "caixa", onde: "passo 05" },
      { texto: "Até a quitação, o imóvel fica em garantia do banco. Você mora e usa, e paga o IPTU e o condomínio.", fonte: "alienacao", onde: "arts. 23 e 24" },
      { texto: "Depois de quitar, o banco tem 30 dias para entregar o termo de quitação.", fonte: "alienacao", onde: "art. 25" },
    ],
  },
];

// O que ter em mãos para a simulação sair parecida com a proposta do banco.
export const DADOS_DA_SIMULACAO: { grupo: string; itens: string[] }[] = [
  { grupo: "Você", itens: ["Data de nascimento de quem vai compor a renda", "Estado civil e dependentes", "Renda bruta e renda líquida", "Como ganha: carteira assinada, servidor, autônomo, empresa", "Bancos em que já tem conta"] },
  { grupo: "O imóvel", itens: ["Cidade e bairro", "Preço combinado", "Novo, usado ou em construção", "Se você já tem outro imóvel no nome", "Em que pé está a negociação"] },
  { grupo: "O plano", itens: ["Quanto quer financiar", "Quanto tem de entrada", "Se vai usar o FGTS", "Em quanto tempo quer pagar", "Dois bancos para comparar"] },
];
