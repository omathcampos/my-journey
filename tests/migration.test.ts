// Migration 0021 (My Journey): local in-memory Postgres (PGlite). Does NOT touch Supabase.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const sql = readFileSync(new URL('../supabase/migrations/0021_journey_base.sql', import.meta.url), 'utf8')

const db = new PGlite()
await db.exec(`
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create role anon nologin;
  create role authenticated nologin;
  grant usage on schema public to anon, authenticated;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  -- a pre-existing table from another app must come out untouched
  create table public.gastos (id int primary key, valor bigint);
  insert into public.gastos values (1, 100);
`)
await db.exec(sql)

const A = '11111111-1111-1111-1111-111111111111'
const B = '22222222-2222-2222-2222-222222222222'
await db.query('insert into auth.users(id, email) values ($1, $2), ($3, $4)', [A, 'a@x.com', B, 'b@x.com'])
const as = (uid: string | null, role = 'authenticated') =>
  db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); set role ${role};`)
const fails = async (q: string, params: unknown[] = []): Promise<string> => {
  try {
    await db.query(q, params)
    return ''
  } catch (e) {
    return (e as Error).message
  }
}

const TABLES = [
  'journey_areas',
  'journey_ciclos',
  'journey_metas',
  'journey_meta_ciclos',
  'journey_registros',
  'journey_corridas',
  'journey_habitos',
  'journey_habito_execucoes',
  'journey_aportes',
  'journey_conquistas',
  'journey_revisoes',
]

describe('migration 0021 journey_base', () => {
  it('creates only journey_ tables and leaves existing ones alone', async () => {
    await db.exec('reset role')
    const names = (
      await db.query<{ table_name: string }>(
        "select table_name from information_schema.tables where table_schema='public'",
      )
    ).rows.map((r) => r.table_name)
    expect(names.filter((n) => n !== 'gastos').sort()).toEqual([...TABLES].sort())
    expect((await db.query('select * from public.gastos')).rows).toEqual([{ id: 1, valor: 100 }])
  })

  it('has RLS and the four policies on every table', async () => {
    await db.exec('reset role')
    for (const t of TABLES) {
      const rls = await db.query<{ relrowsecurity: boolean }>(
        'select relrowsecurity from pg_class where oid = $1::regclass',
        [`public.${t}`],
      )
      expect(rls.rows[0]?.relrowsecurity, t).toBe(true)
      const pol = await db.query<{ policyname: string }>(
        'select policyname from pg_policies where tablename = $1 order by 1',
        [t],
      )
      expect(
        pol.rows.map((p) => p.policyname),
        t,
      ).toEqual([`${t}_delete`, `${t}_insert`, `${t}_select`, `${t}_update`])
    }
  })

  it('anon has no access', async () => {
    await as(null, 'anon')
    for (const t of TABLES) expect(await fails(`select * from public.${t}`), t).toMatch(/permission denied/)
  })

  it('each person only sees and changes their own data', async () => {
    await as(A)
    const area = await db.query<{ id: string }>(
      "insert into public.journey_areas(nome) values ('Esporte') returning id",
    )
    const areaId = area.rows[0]!.id
    await as(B)
    expect((await db.query('select * from public.journey_areas')).rows).toHaveLength(0)
    expect(await fails("insert into public.journey_areas(nome, user_id) values ('x', $1)", [A])).toMatch(
      /row-level security/,
    )
    expect(
      (await db.query('update public.journey_areas set nome = $1 where id = $2', ['hack', areaId]))
        .affectedRows,
    ).toBe(0)
    expect((await db.query('delete from public.journey_areas where id = $1', [areaId])).affectedRows).toBe(0)
    await as(A)
    expect((await db.query<{ nome: string }>('select nome from public.journey_areas')).rows[0]?.nome).toBe(
      'Esporte',
    )
  })

  it('validates goal data', async () => {
    await as(A)
    const areaId = (await db.query<{ id: string }>('select id from public.journey_areas')).rows[0]!.id
    const base = 'insert into public.journey_metas(area_id, titulo, tipo_acompanhamento'
    expect(await fails(`${base}) values ($1, 'ok', 'quantidade')`, [areaId])).toBe('')
    expect(await fails(`${base}) values ($1, '   ', 'quantidade')`, [areaId])).toMatch(/check/)
    expect(await fails(`${base}) values ($1, 'x', 'magia')`, [areaId])).toMatch(/check/)
    expect(
      await fails(
        `${base}, data_inicio, data_fim) values ($1, 'x', 'conclusao', '2027-02-01', '2027-01-01')`,
        [areaId],
      ),
    ).toMatch(/check/)
    expect(await fails(`${base}, alvo) values ($1, 'x', 'quantidade', -1)`, [areaId])).toMatch(/check/)
  })

  it('validates cycles, contributions, habits and reviews', async () => {
    await as(A)
    expect(
      await fails(
        "insert into public.journey_ciclos(nome, inicio, fim) values ('2027','2027-01-01','2027-12-31')",
      ),
    ).toBe('')
    expect(
      await fails(
        "insert into public.journey_ciclos(nome, inicio, fim) values ('x','2027-02-01','2027-01-01')",
      ),
    ).toMatch(/check/)
    expect(
      await fails("insert into public.journey_aportes(mes, valor_centavos) values ('2027-01', 1500000)"),
    ).toBe('')
    expect(
      await fails("insert into public.journey_aportes(mes, valor_centavos) values ('2027-13', 1)"),
    ).toMatch(/check/)
    expect(
      await fails("insert into public.journey_aportes(mes, valor_centavos) values ('2027-01', -1)"),
    ).toMatch(/check/)
    expect(await fails("insert into public.journey_revisoes(mes, nota) values ('2027-01', 8)")).toBe('')
    expect(await fails("insert into public.journey_revisoes(mes, nota) values ('2027-01', 9)")).toMatch(
      /duplicate/,
    )
    expect(await fails("insert into public.journey_revisoes(mes, nota) values ('2027-02', 11)")).toMatch(
      /check/,
    )
    const h = await db.query<{ id: string }>(
      "insert into public.journey_habitos(nome) values ('Treinar') returning id",
    )
    const hid = h.rows[0]!.id
    expect(
      await fails("insert into public.journey_habito_execucoes(habito_id, data) values ($1,'2027-01-04')", [
        hid,
      ]),
    ).toBe('')
    expect(
      await fails("insert into public.journey_habito_execucoes(habito_id, data) values ($1,'2027-01-04')", [
        hid,
      ]),
    ).toMatch(/duplicate/)
    expect(
      await fails(
        "insert into public.journey_corridas(data, distancia_km, tempo_seg, tipo) values ('2027-03-01', 10, 3000, 'treino')",
      ),
    ).toBe('')
    expect(
      await fails(
        "insert into public.journey_corridas(data, distancia_km, tempo_seg, tipo) values ('2027-03-01', 0, 3000, 'treino')",
      ),
    ).toMatch(/check/)
    expect(
      await fails(
        "insert into public.journey_corridas(data, distancia_km, tempo_seg, tipo) values ('2027-03-01', 10, 3000, 'maratona')",
      ),
    ).toMatch(/check/)
  })

  it('validates activities: type, status, time and links', async () => {
    await as(A)
    const ins = 'insert into public.journey_registros(data, titulo, tipo, status, hora) values'
    expect(await fails(`${ins} ('2027-01-05','Musculação','treino','planejada','18:00')`)).toBe('')
    expect(await fails(`${ins} ('2027-01-05','Jantar','compromisso','realizada',null)`)).toBe('')
    expect(await fails(`${ins} ('2027-01-05','x','dança','realizada',null)`)).toMatch(/check/)
    expect(await fails(`${ins} ('2027-01-05','x','treino','feita',null)`)).toMatch(/check/)
    expect(await fails(`${ins} ('2027-01-05','  ','treino','realizada',null)`)).toMatch(/check/)
    await as(B)
    expect((await db.query('select * from public.journey_registros')).rows).toHaveLength(0)
  })

  it('deleting a user removes their journey data', async () => {
    await db.exec('reset role')
    await db.query('delete from auth.users where id = $1', [A])
    for (const t of TABLES) expect((await db.query(`select 1 from public.${t}`)).rows, t).toHaveLength(0)
  })
})
