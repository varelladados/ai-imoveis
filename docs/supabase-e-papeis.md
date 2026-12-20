# O que falta para ter conta, banco e papéis (Supabase)

Escrito em 2026-12-19. **Nada aqui foi executado:** não há projeto no Supabase, e o SQL abaixo é rascunho sem teste. Parte das
tabelas e dos seis papéis decididos em [`prototipo/etapa-0-arquitetura.md`](../prototipo/etapa-0-arquitetura.md).
A decisão de criar ou não a conta é do dono, no item 1 de
[`pendencias/pendencia-ativa-2026-12-19-o-que-trava-os-itens-abertos.md`](../pendencias/pendencia-ativa-2026-12-19-o-que-trava-os-itens-abertos.md).

## O que só o dono faz

1. Criar a conta e o projeto no Supabase, escolhendo a região (São Paulo, se houver) e o plano.
2. Copiar para o painel da Vercel e para o `.env.local` o endereço do projeto e a chave publicável. A chave secreta só entra se
   alguma rota do servidor precisar dela, e nunca com o prefixo `NEXT_PUBLIC_`.
3. Em Authentication, cadastrar os endereços do site e do computador (`http://localhost:3210`) como destinos do link de entrada.
4. Escolher o serviço que envia o e-mail de entrada. O que vem no Supabase serve para teste e tem limite baixo: conferir o limite
   do dia antes de abrir para o público.
5. Entrar uma vez no app e marcar a própria conta como `admin`, pelo editor de SQL do painel.
6. Aprovar o texto do consentimento e o prazo de guarda.

## O que já está pronto no código e muda de lugar

| Hoje, no aparelho (`app/lib/guardado.ts`) | Vai para |
|---|---|
| `ai.favoritos` (com anotação) | `favoritos` |
| `ai.memorias` | `memorias`, escopo `usuario` |
| `ai.historico` e a conversa de agora | `conversas` (ficha, estado e falas em JSON) |
| `ai.buscas` | `buscas_salvas` |
| `ai.voz` (aceite do ditado) | fica no aparelho: o aviso é sobre aquele navegador |

Sem conta, tudo continua funcionando como hoje. No primeiro acesso, o app pergunta se a pessoa quer levar o que está no aparelho.

## Quem pode o quê

| Papel | Tela no MVP 2 | Lê | Muda |
|---|---|---|---|
| `visitante` (sem conta) | sim | imóveis públicos, dicionário | nada no banco |
| `usuario` | sim | o mesmo, e o que é seu | só o que é seu |
| `corretor` | não | como `usuario` | como `usuario`, até existir o entregável 4 |
| `administrador_imoveis` | não | como `usuario` | como `usuario`, até existir o entregável 4 |
| `imobiliaria` | não | como `usuario` | como `usuario`, até existir o entregável 4 |
| `admin` | sim | o mesmo, e a fonte privada | dicionário e memória global |

O admin **não** lê favoritos, anotações nem conversas dos outros. A tela não é a trava: quem decide é a regra no banco.

## Rascunho do banco (não executado)

```sql
create type papel as enum ('visitante','usuario','corretor','administrador_imoveis','imobiliaria','admin');

create table usuarios (
  id uuid primary key references auth.users on delete cascade,
  papel papel not null default 'usuario',
  consentimento_em timestamptz,          -- vazio = não consentiu: nada de memória nem histórico no banco
  criado_em timestamptz not null default now()
);

create table imoveis (
  id text primary key,
  fonte text not null,
  privado boolean not null default true, -- só aparece para todos quando alguém decide
  intencao text not null check (intencao in ('alugar','comprar')),
  tipo text not null, bairro text not null, quadra text,
  preco integer not null,
  -- vazio = o anúncio não informa; 0 = não tem. Nunca pôr "default 0" aqui.
  condominio integer, iptu integer, quartos smallint, suites smallint, vagas smallint, area integer,
  atributos jsonb not null default '{}', fotos jsonb not null default '[]', contato jsonb,
  atualizado_em timestamptz not null default now()
);

create table favoritos (
  usuario_id uuid not null references usuarios on delete cascade,
  imovel_id text not null references imoveis on delete cascade,
  anotacao text not null default '',
  criado_em timestamptz not null default now(),
  primary key (usuario_id, imovel_id)
);

create table conversas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references usuarios on delete cascade,
  perfil jsonb not null, estado jsonb not null, falas jsonb not null default '[]',
  criado_em timestamptz not null default now()
);

create table buscas_salvas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references usuarios on delete cascade,
  perfil jsonb not null, vistos jsonb not null default '[]',
  criado_em timestamptz not null default now()
);

create table memorias (
  id uuid primary key default gen_random_uuid(),
  escopo text not null check (escopo in ('usuario','global')),
  usuario_id uuid references usuarios on delete cascade,
  termo text not null, contexto text not null, significado jsonb not null,
  ocorrencias integer not null default 1, confianca real not null default 1,
  origem text not null check (origem in ('seed','manual','aprendida')),
  check ((escopo = 'usuario') = (usuario_id is not null))
);

create table dicionario (
  termo text primary key, variantes text[] not null default '{}', registro text,
  canonico jsonb not null, praca text not null default 'DF', origem text not null
);
```

Acesso: em toda tabela, `enable row level security`. Sem regra, ninguém lê.

```sql
-- security definer: lê o papel sem esbarrar na regra da própria tabela usuarios
create function eh_admin() returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.usuarios where id = (select auth.uid()) and papel = 'admin') $$;

alter table usuarios enable row level security;
create policy "lê o próprio cadastro" on usuarios for select using (id = (select auth.uid()));
create policy "muda o próprio consentimento" on usuarios for update
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- sem isto, qualquer pessoa se faria admin: a regra acima escolhe a linha, não a coluna
revoke insert, update on usuarios from anon, authenticated;
grant update (consentimento_em) on usuarios to authenticated;

alter table favoritos enable row level security;
create policy "só os meus" on favoritos for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
-- conversas e buscas_salvas: a mesma regra

alter table memorias enable row level security;
create policy "lê as suas e as globais" on memorias for select
  using (escopo = 'global' or usuario_id = (select auth.uid()));
create policy "muda as suas" on memorias for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
create policy "admin muda as globais" on memorias for all to authenticated
  using (escopo = 'global' and eh_admin()) with check (escopo = 'global' and eh_admin());

alter table imoveis enable row level security;
create policy "públicos para todos, privados só para o admin" on imoveis for select
  using (not privado or eh_admin());

alter table dicionario enable row level security;
create policy "todos leem" on dicionario for select using (true);
create policy "só o admin muda" on dicionario for all to authenticated using (eh_admin()) with check (eh_admin());
```

Falta no rascunho: a linha em `usuarios` criada junto com a conta (gatilho em `auth.users`) e a exigência de
`consentimento_em` preenchido para gravar em `memorias` e `conversas`.

## Ordem de construção, depois da conta criada

1. Banco e regras, com teste que entra como duas pessoas e prova que uma não lê nem muda o que é da outra, e que ninguém muda o
   próprio papel.
2. Fonte `postgres` na `PropertySource`, com o seed carregado e os mesmos testes da fonte de hoje.
3. Entrada por link no e-mail; sem conta, nada muda.
4. Consentimento e "apagar tudo", que apaga também a conta no banco.
5. Favoritos, memórias, conversas e buscas salvas por conta, com a pergunta de levar o que está no aparelho.
6. Tela do dicionário no ar e fonte privada, só para o `admin`.
7. Aviso das buscas salvas por e-mail ou push, que ainda pede escolher o serviço de envio.

## Antes de anúncio real entrar no banco

`contato` guarda nome e telefone de terceiro, e a regra de leitura de `imoveis` vale para a linha inteira. Antes de publicar
anúncio real, o contato vai para uma tabela própria, lida só pelo servidor.
