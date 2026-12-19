# Migration 0021: `journey_base` (aplicada em 19/12/2026)

Arquivo: `supabase/migrations/0021_journey_base.sql`. **Aplicada no Supabase após aprovação.** Conferido: 11 tabelas, RLS ligada e 4 políticas em cada, `anon` sem acesso; nenhum alerta novo do advisor.

## O que faz

Cria 11 tabelas novas, todas com prefixo `journey_`:
`journey_areas`, `journey_ciclos`, `journey_metas`, `journey_meta_ciclos`, `journey_registros`, `journey_corridas`, `journey_habitos`, `journey_habito_execucoes`, `journey_aportes`, `journey_conquistas`, `journey_revisoes`.

- `user_id uuid not null default auth.uid()` com `references auth.users on delete cascade`.
- RLS ligada e quatro políticas por tabela (`_select`, `_insert`, `_update`, `_delete`) usando `(select auth.uid())`.
- `revoke all` de `public`, `anon` e `authenticated`, depois `grant` de CRUD só para `authenticated`. O `anon` não acessa nada.
- Valores em centavos (`bigint`), checagens de domínio (tipos, datas, valores não negativos, mês `yyyy-mm`).

## Impacto

- **Não altera nem lê nenhuma tabela do Finanças.** É só `create table`, `create index`, RLS e grants.
- Reversível: `drop table` das 11 tabelas `journey_*` (sem dados de outras partes do sistema dependendo delas).
- Sem mudança de comportamento no app Finanças.
- Validação local (PGlite): tabelas criadas, RLS e políticas em todas, `anon` negado, isolamento entre usuários, checagens, cascata ao excluir usuário e tabela preexistente intacta.

## Pendente antes de aplicar

1. Sua aprovação explícita.
2. Auditoria ao vivo (políticas, funções e triggers atuais), que estava bloqueada por timeout de conexão com o banco.
3. Depois de aplicada, registrar no README e conferir com `get_advisors`.
