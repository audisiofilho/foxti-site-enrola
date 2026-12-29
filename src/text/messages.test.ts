// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { toClientView } from '../domain/appointment';
import { aCatalog, at } from '../domain/catalog.fixture';
import { aWaitlistEntry, anAppointment } from '../domain/records.fixture';
import { createCalendarFile, googleCalendarLink } from './calendar-invite';
import { bookingMessage, openingMessage, reminderMessage, whatsAppLink } from './messages';

const catalog = aCatalog();
const appointment = anAppointment({ serviceIds: ['cut', 'mask'] });
const own = toClientView(appointment, 'Jaqueline Moura');

describe('convite de calendário', () => {
  const file = createCalendarFile(own, catalog);

  it('marca o instante certo, com o fuso do salão já descontado', () => {
    expect(file).toContain('DTSTART:20261231T170000Z\r\n');
    expect(file).toContain('DTEND:20261231T184500Z\r\n');
  });

  it('protege vírgula e ponto e vírgula, que o formato usa como separador', () => {
    expect(file).toContain('LOCATION:Salão Enrola\\, Rua do Novelo\\, 88\\, Centro\r\n');
  });

  it('dobra linha comprida sem cortar letra acentuada ao meio', () => {
    const encoder = new TextEncoder();
    const lines = file.split('\r\n');
    expect(Math.max(...lines.map((line) => encoder.encode(line).length))).toBeLessThanOrEqual(75);
    const unfolded = file.replace(/\r\n /g, '');
    expect(unfolded).toContain('DESCRIPTION:Código da marcação: K7M\u00a04XQ. Use no site');
  });

  it('leva os mesmos horários para o Google Agenda', () => {
    const link = new URL(googleCalendarLink(own, catalog));
    expect(link.searchParams.get('dates')).toBe('20261231T170000Z/20261231T184500Z');
    expect(link.searchParams.get('text')).toBe('Enrola: Corte e Hidratação com Ana');
  });
});

describe('mensagens prontas', () => {
  it('contam o que foi marcado, com dia, hora, quem atende, preço e código', () => {
    expect(bookingMessage(own, catalog)).toBe(
      'Marquei no Enrola: corte e hidratação, quinta, 31 de dezembro, às 14h, com Ana.\n' +
        'Fica na Rua do Novelo, 88, Centro. Dá R$\u00a0110.\n' +
        'Código para remarcar ou cancelar: K7M\u00a04XQ.',
    );
  });

  it('chamam a cliente pelo primeiro nome no lembrete', () => {
    const message = reminderMessage(appointment, 'Jaqueline Moura', catalog);
    expect(message).toMatch(/^Oi, Jaqueline! Aqui é do Enrola\./);
    expect(message).toContain('quinta, 31 de dezembro, às 14h, com Ana');
    expect(message).toContain('Leva 1h45.');
  });

  it('oferecem o encaixe com o tempo e o preço daquele cabelo', () => {
    const slot = { date: '2026-12-31', startsAt: at(14, 15), professionalId: 'bia' } as const;
    const quote = { minutes: 105, priceInCents: 11000 };
    const message = openingMessage({ entry: aWaitlistEntry(), slot, quote }, 'Marluce', catalog);
    expect(message).toContain('às 14h15, com Bia');
    expect(message).toContain('leva 1h45 e dá R$\u00a0110');
  });

  it('abrem o WhatsApp com o texto inteiro, com ou sem número', () => {
    const text = 'Oi & tchau?\nAté já';
    expect(whatsAppLink(text, null)).toBe(
      'https://wa.me/?text=Oi%20%26%20tchau%3F%0AAt%C3%A9%20j%C3%A1',
    );
    expect(whatsAppLink('Oi', '88900000001')).toBe('https://wa.me/5588900000001?text=Oi');
  });
});
