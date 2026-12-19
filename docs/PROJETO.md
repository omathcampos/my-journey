# My Journey: briefing do produto

Slogan: _Sua evolução não tem prazo de validade._ Papel esperado de quem implementa: arquiteto, engenheiro full-stack e especialista em UX/UI. Qualidade de produto, não protótipo: funcional, integrado ao banco e pensado para uso por vários anos.

## 1. Visão

Cadastrar, organizar e acompanhar metas de curto, médio e longo prazo. O primeiro ciclo é 2027, mas nada pode ser limitado a um ano.

- Ciclos anuais (2027, 2028…) e ciclos personalizados.
- Metas sem data de término e metas que atravessam vários anos (uma meta de 2028 pode nascer em 2027).
- Hábitos recorrentes, registro de atividades, histórico de evolução, retrospectivas anuais e comparação entre períodos.
- O histórico **nunca** é apagado automaticamente quando um ciclo termina.

## 2. Supabase existente (requisito crítico)

Já existe o app financeiro **Finanças V2**, com um projeto Supabase. O My Journey usa **o mesmo projeto e a mesma base**:

- Não criar outro projeto nem outra instância; não substituir configurações; não alterar nem excluir tabelas do Finanças sem autorização explícita.
- Tabelas próprias com prefixo `journey_` (ver auditoria para convenções), sem colisão com as do Finanças.
- Reutilizar a autenticação existente (e-mail e senha do Supabase Auth); não criar contas duplicadas.
- RLS em todas as tabelas, isolamento por usuário. Nunca expor `SUPABASE_SERVICE_ROLE_KEY` no frontend; usar variáveis de ambiente; nada de credenciais no código.
- Migrations versionadas e **aditivas**. Antes de aplicar qualquer uma: apresentar o SQL, explicar o impacto e obter aprovação.
- Integração financeira **somente leitura**: não alterar lançamentos do Finanças, não duplicar despesas, não mexer em saldo. Aportes da meta de economia ficam em tabela própria, separados dos lançamentos originais.

## 3. Stack

Next.js, React, TypeScript, React-Bootstrap, CSS Variables, Supabase Client (Server Components, Server Actions ou Route Handlers), PostgreSQL, Recharts, Lucide, deploy na Vercel. Sem Axios, sem outra biblioteca de componentes, sem dependências desnecessárias. Responsivo e acessível.

## 4. Identidade visual

Minimalista, moderno, profissional (referências: Linear, Notion, Apple Health). Azul como cor principal, cinza para superfícies, amarelo para destaques, verde para concluído, vermelho só para alertas relevantes. Tema claro e escuro alternáveis. Desktop com sidebar fixa; mobile com navegação inferior ou compacta e ações principais ao alcance de uma mão. Espaçamento em múltiplos de 8 px; títulos 24–28, seção 18–20, card 16–18, texto 14–16, metadados 12–13, indicadores 28–36 px.

## 5. Navegação

Dashboard, Minhas metas, Atividades, Financeiro, Calendário, Relatórios, Conquistas, Configurações. Seletor de ciclo ativo e uma área de metas de longo prazo, que não pertencem a um ciclo específico.

## 6. Dashboard

Saudação, ciclo selecionado, progresso geral e por área, totais (metas, concluídas, em andamento, atrasadas), atividades recentes, próximos compromissos, resumo financeiro, frequência de atividades físicas e destaques do mês. Dados reais, cálculo único por indicador.

Progresso geral: cinco áreas com peso igual (Família e relacionamento, Esporte e saúde, Financeiro, Profissional, Espiritual), cada uma pela **média** do progresso das suas metas. Metas de longo prazo não distorcem o progresso de um ciclo anual.

## 7. Metas

Campos: título, descrição, categoria, tipo de acompanhamento, prioridade, início, término opcional, ciclo (quando houver), status, progresso, histórico, observações.

Tipos de acompanhamento: **quantidade**, **financeiro**, **frequência**, **conclusão**, **performance** e **recorrência**; o progresso é calculado conforme o tipo. Ações: criar, editar, arquivar, concluir, pausar, consultar histórico, duplicar para outro ciclo. Arquivar não apaga histórico.

## 8. Atividades e hábitos

Registro com tipo, data, duração, quantidade, observações e meta relacionada (anexos ficam para depois). O progresso das metas relacionadas atualiza automaticamente. Calendário de atividades e histórico pesquisável.

## 9. Módulo esportivo

- **Corridas:** distância, tempo, pace (segundos ÷ km), data, tipo (treino ou prova), nome da prova, observações.
- **Recorde pessoal:** só é validado por uma **prova**; treino nunca valida RP. Guarda distância, tempo, pace, prova, data, recorde anterior e novo.
- **Musculação:** data, modalidade, duração opcional, observações; indicadores de treinos no mês e no ano, média semanal, meta mensal e evolução da frequência.

## 10. Módulo financeiro

Acompanha metas financeiras pessoais: total acumulado, meta principal, progresso, depósitos, evolução mensal, planejado versus realizado. Entradas são manuais. Valor planejado **não** conta como economizado. Meta de economia regular e meta de reserva do décimo terceiro são distintas e somam o total sem duplicação. Qualquer leitura do Finanças V2 segue a seção 2.

## 11 a 14. Calendário, relatórios, conquistas e revisão mensal

- **Calendário mensal** com treinos, provas, devocionais, jantares, viagens, compromissos, prazos e revisões; filtro por categoria; passado e futuro.
- **Relatórios:** progresso anual e por categoria, evolução mensal, frequência de hábitos, treinos, economia acumulada, metas concluídas e pendentes, comparação entre ciclos e retrospectiva anual.
- **Conquistas:** descrição, data e imagem opcional, em linha do tempo.
- **Revisão mensal:** metas concluídas e não concluídas, progresso por categoria, treinos, evolução financeira, conquistas, pontos de atenção e reflexão pessoal (o que foi bem, o que melhorar, foco do próximo mês), com histórico.

## 15. Metas iniciais (seed)

As metas do ciclo 2027 (cinco áreas: família e relacionamento, esporte e saúde, financeiro, profissional, espiritual) são **dados iniciais da conta do usuário**, inseridos por seed e depois totalmente editáveis na interface. Elas **não ficam no código** nem neste repositório público. Regras que o modelo precisa respeitar:

- Todo recorde pessoal de corrida é conquistado **em prova**; metas "com a Isabella" de ritmo não são RP.
- Metas de "abençoar pessoas" são compromissos pessoais com registro de conclusão, sem expor valores ou informações privadas.
- A meta de se tornar Engineer é de longo prazo: começa em 2027 com horizonte em 2028.

## 16. Regras de desenvolvimento

Sem dados duplicados nem perda de histórico; sem dados simulados em produção; sem sobrescrever estruturas do Finanças; não ignorar erros de requisição; um único cálculo por indicador (regras centralizadas); componentes reutilizáveis; tipagem adequada; estados de carregamento, erro e vazio; responsivo; testes para cálculos de progresso e regras críticas; migrations documentadas; compatível com o Finanças V2.

## 17. Etapas

1. **Auditoria** (Supabase e repositório existentes). 2. **Arquitetura** (pastas, entidades, modelo relacional, migrations). 3. **Fundação** (projeto, dependências, autenticação, temas, layout). 4. **MVP** (dashboard, metas, atividades, esportivo, financeiro, persistência). 5. **Expansão** (calendário, relatórios, conquistas, revisões, comparação de ciclos). 6. **Testes e deploy** (regras, responsividade, RLS, integração com o Finanças, Vercel).

A cada etapa: o que foi feito, arquivos alterados, testes e pendências. Na dúvida sobre algo que afete dados existentes, perguntar antes.

## 18. Gerenciamento completo pelo frontend (obrigatório)

Nada de depender de código, SQL Editor ou painel do Supabase no dia a dia. Pelo frontend: criar, editar, arquivar e duplicar metas; criar categorias e subcategorias; prioridades, prazos, metas recorrentes e de longo prazo; vincular metas a ciclos; criar, editar, arquivar e consultar ciclos (anuais e personalizados); registrar qualquer atividade; gerenciar categorias iniciais (Família e relacionamento, Esporte e saúde, Financeiro, Profissional, Espiritual) e hábitos (frequência semanal ou mensal, execução, calendário, histórico, pausar).

Experiência: botão de adicionar sempre acessível; modais ou páginas de cadastro; validação, mensagens de sucesso e erro; confirmação para ações destrutivas; indicadores atualizados após salvar; estados de carregamento; edição de registros anteriores. Requisito técnico: todas as operações passam pela aplicação conectada ao Supabase, com RLS, e o frontend não acessa tabelas financeiras sensíveis do Finanças.
