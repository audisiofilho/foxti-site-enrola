// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Contact, ContactField } from '../../domain/client';
import { useSalon } from '../../react/salon-context';
import { formatPhoneAsTyped } from '../../text/words';
import { CONTACT_MESSAGES } from '../../text/problems';
import { Button } from '../../ui/button';
import { TextArea, TextField } from '../../ui/field';
import styles from './contact-step.module.css';
import { Step } from './step';

const TEST_CONTACT: Contact = { name: 'Pessoa de Teste', phone: '(88) 90000-0000' };
const LONGEST_NAME = 80;
const LONGEST_NOTE = 240;

interface ContactStepProps {
  number: number;
  contact: Contact;
  /** Sem recado, o campo não aparece. */
  note?: string;
  /** Campos com problema, só depois que a pessoa tentou marcar. */
  problems: readonly ContactField[];
  onContact: (contact: Contact) => void;
  onNote?: (note: string) => void;
}

export function ContactStep({
  number,
  contact,
  note,
  problems,
  onContact,
  onNote,
}: ContactStepProps) {
  const { demo } = useSalon();
  const problemWith = (field: ContactField) =>
    problems.includes(field) ? CONTACT_MESSAGES[field] : undefined;
  return (
    <Step
      id="contact"
      number={number}
      title="Seus dados"
      hint={
        demo
          ? 'Isto é uma demonstração: o que você escrever fica só neste navegador.'
          : 'Ficam com o salão, só para cuidar do seu atendimento.'
      }
    >
      {demo && (
        <Button
          look="outline"
          size="small"
          className={styles.test}
          onClick={() => onContact(TEST_CONTACT)}
        >
          Preencher com dados de teste
        </Button>
      )}
      <div className={styles.fields}>
        <TextField
          label="Nome"
          name="name"
          autoComplete="name"
          maxLength={LONGEST_NAME}
          value={contact.name}
          problem={problemWith('name')}
          onChange={({ target }) => onContact({ ...contact, name: target.value })}
        />
        <TextField
          label="WhatsApp"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="(88) 90000-0000"
          value={contact.phone}
          problem={problemWith('phone')}
          onChange={({ target }) =>
            onContact({ ...contact, phone: formatPhoneAsTyped(target.value, contact.phone) })
          }
        />
      </div>
      {onNote && (
        <TextArea
          label="Recado para o salão"
          hint="Se quiser. Alergia, criança junto, uma foto que você vai levar."
          maxLength={LONGEST_NOTE}
          value={note}
          onChange={({ target }) => onNote(target.value)}
        />
      )}
    </Step>
  );
}
