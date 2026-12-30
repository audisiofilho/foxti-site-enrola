// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Tudo que o salão pode recusar. A tela transforma cada motivo em uma frase com saída. */
export const RULE_VIOLATIONS = [
  'slot-taken',
  'service-unavailable',
  'contact-invalid',
  'code-not-found',
  'deadline-passed',
  'appointment-closed',
  'transition-not-allowed',
  'block-over-appointment',
  'waitlist-incomplete',
  'sign-in-refused',
] as const;
export type RuleViolation = (typeof RULE_VIOLATIONS)[number];

export class SalonRuleError extends Error {
  readonly violation: RuleViolation;

  constructor(violation: RuleViolation) {
    super(violation);
    this.name = 'SalonRuleError';
    this.violation = violation;
  }
}
