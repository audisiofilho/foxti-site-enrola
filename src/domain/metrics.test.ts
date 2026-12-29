// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { EVERY_DAY, aProfessional, at } from './catalog.fixture';
import {
  attendanceOf,
  rankServices,
  recoveredByWaitlist,
  revenueOf,
  within,
  workloadOf,
} from './metrics';
import { busyPeriods } from './records';
import { anAppointment } from './records.fixture';

const HOUR = 60;
const ana = aProfessional();

describe('ocupação', () => {
  const week = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'] as const;

  it('divide o tempo marcado pela jornada, sem almoço, feriado nem folga', () => {
    const partTime = aProfessional({ week: { ...EVERY_DAY, monday: null } });
    const appointments = [
      anAppointment({ id: 'x', startsAt: at(9), endsAt: at(12) }),
      anAppointment({ id: 'y', startsAt: at(14), endsAt: at(17), status: 'done' }),
      anAppointment({ id: 'z', startsAt: at(17), endsAt: at(18), status: 'noShow' }),
      anAppointment({ id: 'w', date: '2027-01-08' }),
    ];
    const occupancy = { busy: busyPeriods({ appointments, blocks: [] }), closures: [] };

    // Terça, quarta e quinta de 8 horas. Segunda é folga e sexta é Ano-Novo.
    expect(workloadOf(partTime, week, appointments, occupancy)).toEqual({
      professionalId: 'ana',
      bookedMinutes: 6 * HOUR,
      availableMinutes: 24 * HOUR,
      occupancy: 0.25,
    });
  });

  it('desconta bloqueio da jornada, mas só a parte que cai dentro dela', () => {
    const block = {
      id: 'b',
      professionalId: 'ana',
      date: '2026-12-31',
      startsAt: at(11),
      endsAt: at(14),
      reason: 'Curso',
    } as const;
    const occupancy = { busy: busyPeriods({ appointments: [], blocks: [block] }), closures: [] };
    expect(workloadOf(ana, ['2026-12-31'], [], occupancy).availableMinutes).toBe(6 * HOUR);
  });

  it('é zero, e não uma divisão por zero, quando a pessoa não trabalhou', () => {
    expect(workloadOf(ana, ['2027-01-03'], [], { busy: [], closures: [] }).occupancy).toBe(0);
  });
});

describe('faltas, procura e dinheiro', () => {
  const month = [
    anAppointment({ id: '1', status: 'done', serviceIds: ['cut', 'mask'], priceInCents: 15000 }),
    anAppointment({ id: '2', status: 'done', serviceIds: ['cut'], priceInCents: 9000 }),
    anAppointment({ id: '3', status: 'done', serviceIds: ['mask'], priceInCents: 5000 }),
    anAppointment({ id: '4', status: 'noShow', serviceIds: ['cut'], priceInCents: 9000 }),
    anAppointment({ id: '5', status: 'cancelled', serviceIds: ['mask'], priceInCents: 5000 }),
    anAppointment({ id: '6', serviceIds: ['cut'], priceInCents: 11000, origin: 'waitlist' }),
  ];

  it('calcula a falta sobre quem devia ter vindo', () => {
    expect(attendanceOf(month)).toEqual({ done: 3, noShows: 1, noShowRate: 0.25 });
  });

  it('ordena os serviços mais pedidos sem contar cancelamento', () => {
    expect(rankServices(month)).toEqual([
      { serviceId: 'cut', bookings: 4 },
      { serviceId: 'mask', bookings: 2 },
    ]);
  });

  it('separa o que já entrou do que ainda está marcado', () => {
    expect(revenueOf(month)).toEqual({ earnedInCents: 29000, bookedInCents: 11000 });
  });

  it('soma o que a lista de espera recuperou', () => {
    expect(recoveredByWaitlist(month)).toEqual({ bookings: 1, priceInCents: 11000 });
  });

  it('recorta o período com as duas pontas incluídas', () => {
    const days = ['2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04'] as const;
    const appointments = days.map((date) => anAppointment({ id: date, date }));
    const week = within(appointments, { from: '2026-12-28', to: '2027-01-03' });
    expect(week.map(({ date }) => date)).toEqual(['2026-12-28', '2027-01-03']);
  });
});
