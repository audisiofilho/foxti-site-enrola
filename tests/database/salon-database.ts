// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { readFile, readdir } from 'node:fs/promises';
import type { Database } from '../../src/salon/live/database';
import { readRefusal } from '../../src/salon/live/rule-refusal';

const SUPABASE_FOLDER = new URL('../../supabase/', import.meta.url);
export const STAFF_ID = '00000000-0000-4000-8000-000000000001';

/** O que o Supabase já traz pronto, com as permissões abertas que ele dá por padrão. */
const SUPABASE_BASE = `
  create role anon; create role authenticated;
  create schema extensions; create schema auth;
  grant usage on schema public, extensions, auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    'select nullif(current_setting(''test.user_id'', true), '''')::uuid';
  create publication supabase_realtime;
`;

type Role = 'anon' | 'authenticated';

/** Um Postgres novo, com a migração, respondendo como o Supabase. */
export async function openTestDatabase(): Promise<PGlite> {
  const postgres = await PGlite.create({ extensions: { btree_gist } });
  await postgres.exec(SUPABASE_BASE);
  const migrations = (await readdir(new URL('migrations/', SUPABASE_FOLDER))).toSorted();
  for (const file of migrations) await postgres.exec(await readScript(`migrations/${file}`));
  await postgres.exec(`insert into auth.users values ('${STAFF_ID}')`);
  return postgres;
}

/** Volta ao salão recém-montado, sem pagar por um Postgres novo a cada teste. */
export async function resetTestDatabase(postgres: PGlite): Promise<void> {
  await postgres.exec(`
    truncate public.staff, public.services, public.professionals, public.policy, public.closures,
      public.clients, public.appointments, public.blocks, public.waitlist;
    insert into public.staff values ('${STAFF_ID}');
  `);
  await postgres.exec(await readScript('seed.sql'));
}

const readScript = (file: string) => readFile(new URL(file, SUPABASE_FOLDER), 'utf8');

/** Quem está falando com o banco: visitante sem `userId`, ou uma conta. */
export function connectAs(postgres: PGlite, userId = ''): Database {
  const role: Role = userId ? 'authenticated' : 'anon';
  return {
    call: async <Result>(name: string, args: Readonly<Record<string, unknown>> = {}) => {
      const names = Object.keys(args);
      const list = names.map((arg, index) => `${arg} => $${index + 1}`).join(', ');
      const values = Object.values(args);
      try {
        return await postgres.transaction(async (transaction) => {
          await transaction.query("select set_config('test.user_id', $1, true)", [userId]);
          await transaction.exec(`set local role ${role}`);
          const { rows } = await transaction.query<{ result: Result }>(
            `select public.${name}(${list}) as result`,
            values,
          );
          return rows[0]?.result as Result;
        });
      } catch (error) {
        throw readRefusal(error as Error & { code?: string });
      }
    },
    onChange: () => () => undefined,
    session: {
      isSignedIn: () => Promise.resolve(userId !== ''),
      signIn: () => Promise.resolve(),
      signOut: () => Promise.resolve(),
    },
  };
}
