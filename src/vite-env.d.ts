// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

interface ImportMetaEnv {
  /** Endereço do projeto no Supabase. Sem ele, o site abre em demonstração. */
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}
