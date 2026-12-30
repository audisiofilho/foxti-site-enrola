// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { StaffSession } from '../salon';

/** O que o salão de verdade precisa do banco. Quem fala com o Supabase fica atrás disto. */
export interface Database {
  /** Chama uma função do banco. Regra quebrada vira SalonRuleError. */
  call<Result = void>(name: string, args?: Readonly<Record<string, unknown>>): Promise<Result>;
  /** Avisa quando outra pessoa mudou algo que este login pode ver. Devolve como parar de ouvir. */
  onChange(listener: () => void): () => void;
  session: StaffSession;
}
