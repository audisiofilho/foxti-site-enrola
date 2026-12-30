// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { ContactField } from '../domain/client';
import { SalonRuleError, type RuleViolation } from '../domain/rule-error';
import { SALON_PHONE } from './salon-info';

/** O que aconteceu e o que fazer. A cliente lê isto; nunca o nome do erro. */
const VIOLATION_MESSAGES: Readonly<Record<RuleViolation, string>> = {
  'slot-taken': 'Alguém pegou esse horário agora há pouco. Escolha outro.',
  'service-unavailable': 'Um dos serviços saiu da tabela. Escolha de novo o que você quer fazer.',
  'contact-invalid': 'Confira o nome e o WhatsApp com DDD.',
  'code-not-found':
    'Não achamos esse código. Confira as seis letras e números que apareceram quando você marcou.',
  'deadline-passed': `O prazo para mudar pelo site já passou. Fale com o salão pelo telefone ${SALON_PHONE}.`,
  'appointment-closed': 'Esse horário já foi encerrado e não muda mais.',
  'transition-not-allowed':
    'O atendimento mudou de situação em outra tela. Confira e tente de novo.',
  'block-over-appointment': 'Já tem cliente marcada nesse período. Remarque antes de bloquear.',
  'sign-in-refused':
    'E-mail ou senha não conferem, ou essa conta ainda não está na equipe do salão.',
  'waitlist-incomplete': 'Escolha pelo menos um serviço, um dia e um período.',
};

const UNEXPECTED = 'Não deu certo agora. Confira a internet e tente de novo.';

export function explain(error: unknown): string {
  return error instanceof SalonRuleError ? VIOLATION_MESSAGES[error.violation] : UNEXPECTED;
}

export const CONTACT_MESSAGES: Readonly<Record<ContactField, string>> = {
  name: 'Escreva o seu nome.',
  phone: 'Escreva o WhatsApp com DDD, como (88) 90000-0000.',
};
