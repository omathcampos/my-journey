# Etapa 1: auditoria do Supabase existente

Origem: as 20 migrations versionadas do Finanças V2 (0001 a 0020). Nenhuma alteração foi feita no banco. A verificação **ao vivo** (políticas, funções, triggers e permissões no projeto real) ficou **pendente**: as consultas SQL deram timeout em 19/12/2026. Refazer antes da Etapa 2.

## O que existe

- Postgres 17, região sa-east-1, um único projeto Supabase compartilhado.
- **17 tabelas em `public`, todas com `user_id` e RLS:** `perfil`, `listas`, `gastos`, `parcelas`, `assinaturas`, `fixos`, `rendas`, `regras_estabelecimento`, `recorrente_valores`, `recorrente_status`, `viagens`, `viagem_gastos`, `viagem_compras_moeda`, `cofrinhos`, `entradas`, `cartoes`, `pagamentos`.
- **Funções:** resumos e lançamentos (`resumo_mes`, `lancamentos`, `parcelas_*`, `viagem_*`, `valor_no_mes`, `ativo_no_mes`) e de conta (`handle_new_user`, `inicializar_usuario`, `semear_listas_padrao`, `excluir_minha_conta`).
- **Triggers:** `on_auth_user_created` (listas padrão), validações de viagem, limpeza de status e valores de recorrentes, saldo de cofrinho.
- **Autenticação:** Supabase Auth com e-mail e senha, sem confirmação de e-mail. O Finanças usa a chave _publishable_ no navegador. Uma sessão é por domínio: o My Journey, em outro domínio, pede login com a mesma conta.

## Convenções a seguir

- Nomes em snake_case, em português; dinheiro em `bigint` (centavos).
- `id uuid primary key default gen_random_uuid()` e `user_id uuid not null default auth.uid() references auth.users on delete cascade`.
- RLS ligado; quatro policies `<tabela>_select/insert/update/delete` com `(select auth.uid())`; `revoke all` de `anon` e `public`; `grant` só a `authenticated`. Tabelas novas não nascem acessíveis a `anon`.
- Migrations `NNNN_nome.sql`, aditivas, com teste em Postgres local (PGlite). **A próxima numeração livre é a 0021.** Como o My Journey vive em outro repositório, combinar a numeração para não colidir.

## Decisões e riscos

1. **Prefixo `journey_`:** não colide com nenhuma tabela existente.
2. **Exclusão de conta:** decidido que o My Journey não trata esse caso.
3. **Integração financeira somente leitura:** nunca ler `gastos` ou `entradas` direto. Expor só o agregado (total economizado) por função `security invoker`, para o RLS continuar valendo.
4. **Stack:** o Finanças é Vite e React; o My Journey será Next.js e React-Bootstrap, compatível com o mesmo Supabase.
5. **Seed:** as metas iniciais entram na conta do usuário e **não são versionadas** neste repositório público.

## Pendências antes da Etapa 2

- Repetir a auditoria ao vivo no Supabase (políticas, funções, triggers, grants, extensões) quando o banco responder.
- Decidir onde ficam as migrations do My Journey (neste repositório, com numeração própria) e como o seed é aplicado sem expor dados pessoais.
