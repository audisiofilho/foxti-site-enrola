// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { RULE_VIOLATIONS, SalonRuleError } from '../../domain/rule-error';

const EXCLUSION_VIOLATION = '23P01';

/** O banco recusa com o mesmo nome que o domínio usa. Outra falha segue como veio. */
export function readRefusal(error: { message: string; code?: string | undefined }): Error {
  if (error.code === EXCLUSION_VIOLATION) return new SalonRuleError('slot-taken');
  const violation = RULE_VIOLATIONS.find((name) => name === error.message);
  return violation ? new SalonRuleError(violation) : new Error(error.message);
}
