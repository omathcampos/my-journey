# My Journey

Aplicativo pessoal de metas, hábitos e evolução contínua. _Sua evolução não tem prazo de validade._

Status: **planejamento (Etapa 1 de 6 concluída em parte)**. Ainda não há código da aplicação.

- [Briefing do produto](docs/PROJETO.md): visão, requisitos, stack, regras e etapas.
- [Etapa 1: auditoria do Supabase existente](docs/ETAPA-1-AUDITORIA.md): o que já existe e o que precisa ser decidido.

Os dados pessoais (metas iniciais, nomes, valores) **não ficam neste repositório**: entram como seed na conta do usuário, no Supabase.

## Rodando

```bash
npm install
cp .env.example .env.local   # preencha a URL e a chave publishable do Supabase (nunca a service role)
npm run dev
```

Para ver o app sem banco nem login: `NEXT_PUBLIC_LOCAL_MODE=1 npm run dev` (dados em memória, somem ao recarregar).

Verificação completa antes de cada push: `npm run check` (tipos, lint, formato, testes e build).
Teste visual rápido (precisa do app em modo local rodando na porta 3111): `NODE_PATH=$(npm root -g) node scripts/smoke.cjs`.

## Estado

- Etapa 1 (auditoria): `docs/ETAPA-1-AUDITORIA.md`.
- Etapa 2 (arquitetura): `docs/ETAPA-2-ARQUITETURA.md`.
- Etapas 3 a 5 (fundação, MVP e expansão): implementadas — dashboard, metas, atividades (hábitos, corridas, registros), financeiro, calendário, relatórios (comparação de ciclos, mês a mês, revisão mensal), conquistas e configurações, tudo editável pela interface.
- Banco: migration `0021` escrita e testada, **ainda não aplicada** (`docs/MIGRATION-0021.md`).
