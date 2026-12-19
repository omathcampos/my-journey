# Etapa 2: Arquitetura

## Visão geral

Next.js (App Router) + React + TypeScript, interface com React-Bootstrap sobre variáveis CSS próprias (tema claro/escuro), gráficos com Recharts e ícones Lucide. Dados no mesmo projeto Supabase do Finanças, em tabelas `journey_*` isoladas por RLS. Sem Axios: o cliente `@supabase/supabase-js` faz as chamadas.

```
src/
  domain/     regras puras e testadas (progresso, corrida/RP, hábitos, finanças, conquistas, datas)
  data/       interface Api + MemoryApi (modo local) + SupabaseApi + mapeadores linha<->domínio + exemplo genérico
  state/      AuthGate (login/sessão) e JourneyProvider (carrega tudo, mutações, ciclo ativo, toasts)
  components/ shell (sidebar/bottom nav), formulários, UI compartilhada
  app/(app)/  páginas: dashboard, metas, atividades, financeiro, calendário, relatórios, conquistas, configurações
supabase/migrations/0021_journey_base.sql
tests/        domínio, dados, migration (PGlite)
```

Regra de dependência: `domain` não importa nada de React nem de Supabase; `data` depende só de `domain`; a interface depende de `state`, `data` e `domain`.

## Decisões

- **Tudo editável pela interface.** Nenhuma meta, área ou valor está fixo no código. O "exemplo" é apenas dado genérico carregado por botão e editável como qualquer outro.
- **Progresso** (`domain/progress.ts`): cada meta tem progresso 0 a 1 conforme o tipo (quantidade, financeiro, frequência, conclusão, performance, recorrência). Área = média das metas; geral = média das áreas que têm metas (peso igual por área). Metas de longo prazo e arquivadas ficam fora do progresso do ciclo.
- **Corrida**: ritmo = tempo / km. Recorde pessoal só vale em prova, nunca em treino.
- **Financeiro**: planejado e guardado são coisas diferentes. Só aporte marcado como realizado conta como guardado. Valores em centavos inteiros.
- **Hábitos**: frequência semanal (semana de segunda a domingo) ou mensal; aderência limitada ao alvo de cada período; sequência (streak) por períodos cumpridos; pausa sem perder histórico.
- **Modo local** (`NEXT_PUBLIC_LOCAL_MODE=1`): dados em memória, sem login, para desenvolvimento e testes visuais.
- **Autenticação**: a mesma conta do Finanças (e-mail e senha). Sem tela de cadastro aqui.
- **Integração com o Finanças**: somente leitura e ainda não implementada. Proposta: função `security invoker` que agrega `cofrinhos`/`entradas` para sugerir aportes. Nenhuma tabela do Finanças é alterada.

## Banco de dados

Ver `supabase/migrations/0021_journey_base.sql` e `docs/MIGRATION-0021.md` (impacto e plano de aplicação). A migration é aditiva, validada com PGlite e **ainda não foi aplicada** em nenhum banco.
