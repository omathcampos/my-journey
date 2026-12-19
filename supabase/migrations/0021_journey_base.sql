-- My Journey: base schema (additive only; does not touch any Finanças table).
-- Every table: user_id -> auth.users (cascade), RLS on, four policies, no access for anon.

create table public.journey_areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 80),
  cor text not null default '#2563eb' check (cor ~ '^#[0-9a-fA-F]{6}$'),
  ordem integer not null default 0,
  parent_id uuid references public.journey_areas (id) on delete cascade,
  arquivada boolean not null default false,
  criado_em timestamptz not null default now()
);

create table public.journey_ciclos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 80),
  tipo text not null default 'anual' check (tipo in ('anual', 'personalizado')),
  inicio date not null,
  fim date not null,
  arquivado boolean not null default false,
  criado_em timestamptz not null default now(),
  check (fim >= inicio)
);

create table public.journey_metas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  area_id uuid not null references public.journey_areas (id) on delete cascade,
  titulo text not null check (length(btrim(titulo)) between 1 and 140),
  descricao text not null default '',
  tipo_acompanhamento text not null check (
    tipo_acompanhamento in ('quantidade', 'financeiro', 'frequencia', 'conclusao', 'performance', 'recorrencia')
  ),
  prioridade text not null default 'media' check (prioridade in ('alta', 'media', 'baixa')),
  status text not null default 'ativa' check (status in ('ativa', 'pausada', 'concluida', 'arquivada')),
  longo_prazo boolean not null default false,
  data_inicio date,
  data_fim date,
  alvo numeric not null default 0 check (alvo >= 0),
  unidade text not null default '',
  por_periodo integer not null default 1 check (por_periodo >= 1),
  periodo text not null default 'semana' check (periodo in ('semana', 'mes')),
  distancia_km numeric not null default 0 check (distancia_km >= 0),
  alvo_tempo_seg integer not null default 0 check (alvo_tempo_seg >= 0),
  exige_prova boolean not null default false,
  observacoes text not null default '',
  criado_em timestamptz not null default now(),
  check (data_fim is null or data_inicio is null or data_fim >= data_inicio)
);

create table public.journey_meta_ciclos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meta_id uuid not null references public.journey_metas (id) on delete cascade,
  ciclo_id uuid not null references public.journey_ciclos (id) on delete cascade,
  primary key (meta_id, ciclo_id)
);

-- Single source of truth for activities (workouts, appointments, devotionals…), planned or done.
create table public.journey_registros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meta_id uuid references public.journey_metas (id) on delete set null,
  area_id uuid references public.journey_areas (id) on delete set null,
  data date not null,
  hora time,
  titulo text not null check (length(btrim(titulo)) between 1 and 140),
  tipo text not null default 'outro' check (tipo in ('treino', 'compromisso', 'devocional', 'estudo', 'encontro', 'outro')),
  status text not null default 'realizada' check (status in ('planejada', 'realizada', 'cancelada')),
  duracao_min integer not null default 0 check (duracao_min >= 0),
  quantidade numeric not null default 0 check (quantidade >= 0),
  observacoes text not null default '',
  serie_id uuid,
  criado_em timestamptz not null default now()
);

create table public.journey_corridas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meta_id uuid references public.journey_metas (id) on delete set null,
  data date not null,
  distancia_km numeric not null check (distancia_km > 0),
  tempo_seg integer not null check (tempo_seg > 0),
  tipo text not null default 'treino' check (tipo in ('treino', 'prova')),
  prova_nome text not null default '',
  criado_em timestamptz not null default now()
);

create table public.journey_habitos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meta_id uuid references public.journey_metas (id) on delete set null,
  area_id uuid references public.journey_areas (id) on delete set null,
  nome text not null check (length(btrim(nome)) between 1 and 100),
  periodo text not null default 'semana' check (periodo in ('semana', 'mes')),
  por_periodo integer not null default 1 check (por_periodo between 1 and 31),
  pausado boolean not null default false,
  criado_em timestamptz not null default now()
);

create table public.journey_habito_execucoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habito_id uuid not null references public.journey_habitos (id) on delete cascade,
  data date not null,
  unique (habito_id, data)
);

create table public.journey_aportes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meta_id uuid references public.journey_metas (id) on delete set null,
  mes text not null check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  valor_centavos bigint not null check (valor_centavos >= 0),
  tipo text not null default 'regular' check (tipo in ('regular', 'decimo_terceiro', 'outro')),
  situacao text not null default 'planejado' check (situacao in ('planejado', 'realizado')),
  observacoes text not null default '',
  criado_em timestamptz not null default now()
);

create table public.journey_conquistas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meta_id uuid references public.journey_metas (id) on delete set null,
  data date not null,
  titulo text not null check (length(btrim(titulo)) between 1 and 140),
  tipo text not null default 'marco' check (tipo in ('meta', 'recorde', 'marco')),
  criado_em timestamptz not null default now()
);

create table public.journey_revisoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mes text not null check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  conquistas text not null default '',
  dificuldades text not null default '',
  aprendizados text not null default '',
  ajustes text not null default '',
  nota integer not null default 0 check (nota between 0 and 10),
  criado_em timestamptz not null default now(),
  unique (user_id, mes)
);

create index journey_metas_user_area_idx on public.journey_metas (user_id, area_id);
create index journey_registros_meta_data_idx on public.journey_registros (meta_id, data);
create index journey_registros_user_data_idx on public.journey_registros (user_id, data);
create index journey_registros_serie_idx on public.journey_registros (serie_id) where serie_id is not null;
create index journey_corridas_user_data_idx on public.journey_corridas (user_id, data);
create index journey_execucoes_habito_data_idx on public.journey_habito_execucoes (habito_id, data);
create index journey_aportes_user_mes_idx on public.journey_aportes (user_id, mes);

-- RLS + grants for every journey table
do $$
declare
  t text;
begin
  foreach t in array array[
    'journey_areas', 'journey_ciclos', 'journey_metas', 'journey_meta_ciclos', 'journey_registros',
    'journey_corridas', 'journey_habitos', 'journey_habito_execucoes', 'journey_aportes',
    'journey_conquistas', 'journey_revisoes'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t || '_delete', t);
  end loop;
end $$;
