// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { EVERY_DAY, aCatalog, aProfessional, at } from '../../domain/catalog.fixture';
import { NOW, anAppointment, emptyRecords } from '../../domain/records.fixture';
import { layoutDay } from './day-layout';

const catalog = aCatalog({ professionals: [aProfessional()] });
const TODAY = NOW.date;

const columnOf = (records: Partial<typeof emptyRecords>, now = NOW) =>
  layoutDay(TODAY, catalog, { ...emptyRecords, ...records }, now)?.columns[0];

describe('grade do dia', () => {
  it('não existe em feriado nem domingo', () => {
    expect(layoutDay('2027-01-01', catalog, emptyRecords, NOW)).toBeNull();
    expect(layoutDay('2027-01-03', catalog, emptyRecords, NOW)).toBeNull();
  });

  it('vai da primeira à última hora cheia da equipe', () => {
    const late = aProfessional({
      id: 'late',
      week: { ...EVERY_DAY, wednesday: { startsAt: at(12), endsAt: at(19, 30), lunch: null } },
    });
    const layout = layoutDay(
      TODAY,
      aCatalog({ professionals: [aProfessional(), late] }),
      emptyRecords,
      NOW,
    );
    expect(layout?.hours).toEqual({ startsAt: at(9), endsAt: at(20) });
  });

  it('só oferece espaço livre daqui para a frente, na grade de 15 minutos', () => {
    expect(columnOf({}, { ...NOW, minute: at(10, 7) })?.free).toEqual([
      { startsAt: at(10, 15), endsAt: at(12) },
      { startsAt: at(13), endsAt: at(18) },
    ]);
    expect(columnOf({}, { date: '2026-12-31', minute: at(9) })?.free).toEqual([]);
  });

  it('mostra a falta enquanto ninguém ocupa o lugar dela', () => {
    const missed = anAppointment({
      ...{ id: 'missed', date: TODAY, status: 'noShow', startsAt: at(9), endsAt: at(10) },
    });
    const filler = anAppointment({ ...missed, id: 'filler', status: 'done' });
    expect(columnOf({ appointments: [missed] })?.missed).toEqual([missed]);
    expect(columnOf({ appointments: [missed, filler] })?.missed).toEqual([]);
  });

  it('deixa o cancelado fora da grade e devolve o espaço dele', () => {
    const cancelled = anAppointment({
      ...{ date: TODAY, status: 'cancelled', startsAt: at(14), endsAt: at(16) },
    });
    const column = columnOf({ appointments: [cancelled] });
    expect(column?.appointments).toEqual([]);
    expect(column?.free).toContainEqual({ startsAt: at(13), endsAt: at(18) });
  });
});
