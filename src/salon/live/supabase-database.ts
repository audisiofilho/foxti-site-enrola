// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { createClient } from '@supabase/supabase-js';
import { SalonRuleError } from '../../domain/rule-error';
import type { Database } from './database';
import { readRefusal } from './rule-refusal';

/** Liga o salão a um projeto do Supabase. A chave anônima pode aparecer no site: quem protege é o RLS. */
export function connectSupabase(url: string, anonKey: string): Database {
  const client = createClient(url, anonKey);

  const call: Database['call'] = async <Result>(
    name: string,
    args: Readonly<Record<string, unknown>> = {},
  ) => {
    const answer = await client.rpc(name, args);
    if (answer.error) throw readRefusal(answer.error);
    return answer.data as Result;
  };

  return {
    call,
    onChange: (listener) => {
      const channel = client
        .channel('salao')
        .on('postgres_changes', { event: '*', schema: 'public' }, listener)
        .subscribe();
      return () => void client.removeChannel(channel);
    },
    session: {
      isSignedIn: async () => {
        const { data } = await client.auth.getSession();
        return data.session !== null && (await call<boolean>('is_staff'));
      },
      signIn: async (email, password) => {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error?.code === 'invalid_credentials') throw new SalonRuleError('sign-in-refused');
        if (error) throw error;
        if (await call<boolean>('is_staff')) return;
        await client.auth.signOut();
        throw new SalonRuleError('sign-in-refused');
      },
      signOut: async () => {
        await client.auth.signOut();
      },
    },
  };
}
