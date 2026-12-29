// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { byStart, holdsTime } from '../../domain/appointment';
import { findSlots } from '../../domain/availability';
import { contains, overlaps } from '../../domain/interval';
import { shiftOn } from '../../domain/catalog';
import { findOpenings, matchOpening } from '../../domain/openings';
import { quoteServices } from '../../domain/quote';
import { busyPeriods } from '../../domain/records';
import { addDays, eachDay, type SalonMoment } from '../../domain/salon-time';
import type { Salon } from '../salon';
import { BrowserStore } from '../../browser/browser-store';
import { openingMoment } from './demo-clock';
import { createDemoSalon } from './demo-salon';
import type { DemoState } from './demo-state';
import { sampleCatalog } from './sample-catalog';
import { createSampleRecords } from './sample-salon';

const TUESDAY: SalonMoment = { date: '2026-12-29', minute: 11 * 60 };
const WHOLE_AGENDA = { from: '2026-11-01', to: '2027-03-01' } as const;

/** Um navegador de mentira: a mesma gaveta para todas as abas e o aviso que uma manda à outra. */
class FakeBrowser {
  readonly #drawer = new Map<string, string>();
  readonly #tabs: EventTarget[] = [];
  realNow = TUESDAY;
  #nextId = 1;

  openTab(): Salon {
    const events = new EventTarget();
    this.#tabs.push(events);
    const storage = {
      getItem: (key: string) => this.#drawer.get(key) ?? null,
      setItem: (key: string, value: string) => {
        this.#drawer.set(key, value);
        for (const tab of this.#tabs.filter((other) => other !== events)) {
          tab.dispatchEvent(Object.assign(new Event('storage'), { key }));
        }
      },
      removeItem: (key: string) => this.#drawer.delete(key),
    };
    return createDemoSalon({
      store: new BrowserStore<DemoState>(storage, events, 'enrola'),
      readRealClock: () => this.realNow,
      createId: () => `visita-${this.#nextId++}`,
      random: () => (this.#nextId * 0.137) % 1,
    });
  }
}

async function bookFirstSlot(salon: Salon) {
  const catalog = await salon.loadCatalog();
  const now = salon.now();
  const hair = { type: '3B', length: 'medium' } as const;
  const serviceIds = ['corte'];
  const busy = await salon.booking.loadBusyPeriods({ from: now.date, to: addDays(now.date, 45) });
  const [slot] = eachDay(now.date, addDays(now.date, 10)).flatMap((date) =>
    findSlots(date, {
      professionals: catalog.professionals.filter((item) => item.serviceIds.includes('corte')),
      busy,
      closures: catalog.closures,
      rules: catalog.policy,
      durationMinutes: quoteServices(
        catalog.services.filter(({ id }) => id === 'corte'),
        hair,
      ).minutes,
      now,
    }),
  );
  if (!slot) throw new Error('O exemplo não deixou nenhum horário livre.');
  return salon.booking.book({
    contact: { name: 'Pessoa Visitante', phone: '(88) 90000-9999' },
    hair,
    serviceIds,
    slot,
    note: '',
  });
}

describe('salão de exemplo', () => {
  const days = eachDay('2026-12-07', '2027-01-17');
  /** Quem abre às 11h, às 15h e às 22h de cada dia, sem repetir o mesmo momento do salão. */
  const visits = days
    .flatMap((date) => [11, 15, 22].map((hour) => ({ date, minute: hour * 60 })))
    .map((realNow) => openingMoment(realNow, sampleCatalog.closures));
  const moments = [...new Map(visits.map((now) => [`${now.date}/${now.minute}`, now])).values()];
  const salons = moments.map((now) => ({ now, records: createSampleRecords(sampleCatalog, now) }));

  it('abre todo dia do ano com movimento e com a jornada respeitada', () => {
    for (const { now, records } of salons) {
      const inStatus = (wanted: string) =>
        records.appointments.filter((item) => item.date === now.date && item.status === wanted);
      const label = `${now.date}, minuto ${now.minute}`;
      expect(inStatus('done').length, label).toBeGreaterThan(0);
      expect(inStatus('inService').length, label).toBeGreaterThan(0);
      expect(inStatus('confirmed').length, label).toBeGreaterThan(1);
      for (const item of records.appointments) {
        const professional = sampleCatalog.professionals.find(
          ({ id }) => id === item.professionalId,
        );
        const shift = professional && shiftOn(professional, item.date);
        expect(shift && contains(shift, item), item.id).toBe(true);
      }
    }
  });

  it('nunca cruza dois atendimentos da mesma pessoa', () => {
    for (const { records } of salons) {
      const inOrder = records.appointments
        .filter(holdsTime)
        .toSorted((a, b) => a.professionalId.localeCompare(b.professionalId) || byStart(a, b));
      const crossings = inOrder.filter((item, index) => {
        const next = inOrder[index + 1];
        return (
          next?.professionalId === item.professionalId &&
          next.date === item.date &&
          overlaps(item, next)
        );
      });
      expect(crossings).toEqual([]);
    }
  });

  it('tem sempre um espaço vago com mais de uma pessoa da lista que cabe nele', () => {
    for (const { now, records } of salons) {
      const { appointments, blocks, waitlist } = records;
      const occupancy = { busy: busyPeriods({ appointments, blocks }), closures: [] };
      const matches = findOpenings(appointments, sampleCatalog, occupancy, now).map(
        (opening) => matchOpening(opening, waitlist, sampleCatalog, now).length,
      );
      expect(Math.max(...matches), now.date).toBeGreaterThanOrEqual(2);
    }
  });

  it('gera o mesmo salão para o mesmo dia', () => {
    expect(createSampleRecords(sampleCatalog, TUESDAY)).toEqual(
      createSampleRecords(sampleCatalog, TUESDAY),
    );
  });
});

describe('relógio da demonstração', () => {
  const open = (date: SalonMoment['date'], hour: number) =>
    openingMoment({ date, minute: hour * 60 }, []);

  it('usa a hora de verdade com o salão em movimento', () => {
    expect(open('2026-12-29', 14)).toEqual({ date: '2026-12-29', minute: 14 * 60 });
  });

  it('pula para a hora cheia do próximo dia aberto à noite, no domingo e no feriado', () => {
    expect(open('2026-12-29', 21).date).toBe('2026-12-30');
    expect(open('2026-12-31', 21).date).toBe('2027-01-02');
    expect(open('2027-01-03', 11).date).toBe('2027-01-04');
    expect(open('2026-12-29', 6)).toEqual({ date: '2026-12-29', minute: 14 * 60 + 20 });
    expect(open('2027-01-02', 7)).toEqual({ date: '2027-01-02', minute: 10 * 60 + 40 });
  });
});

describe('o que se marca no site', () => {
  let browser: FakeBrowser;
  beforeEach(() => {
    browser = new FakeBrowser();
  });

  it('aparece no painel na hora, também em outra aba', async () => {
    const site = browser.openTab();
    const panel = browser.openTab();
    const onChange = vi.fn();
    panel.subscribe(onChange);

    const booked = await bookFirstSlot(site);

    expect(onChange).toHaveBeenCalled();
    const { appointments, clients } = await panel.staff.loadRecords(WHOLE_AGENDA);
    const received = appointments.find(({ code }) => code === booked.code);
    expect(received).toMatchObject({
      origin: 'site',
      status: 'confirmed',
      startsAt: booked.startsAt,
    });
    expect(clients.find(({ id }) => id === received?.clientId)?.name).toBe('Pessoa Visitante');
  });

  it('não conta para a cliente o que é assunto interno do salão', async () => {
    const booked = await bookFirstSlot(browser.openTab());
    expect(Object.keys(booked)).not.toEqual(
      expect.arrayContaining(['clientId', 'origin', 'phone', 'remindedAt']),
    );
    expect(JSON.stringify(booked)).not.toContain('90000');
  });

  it('é recusado na segunda aba quando a primeira pegou o horário', async () => {
    const [first, second] = [browser.openTab(), browser.openTab()];
    const { date, startsAt, professionalId, hair, serviceIds } = await bookFirstSlot(first);
    const sameSlot = second.booking.book({
      contact: { name: 'Outra Pessoa', phone: '(88) 90000-9998' },
      hair,
      serviceIds,
      slot: { date, startsAt, professionalId },
      note: '',
    });
    await expect(sameSlot).rejects.toMatchObject({ violation: 'slot-taken' });
  });

  it('continua lá quando a visita volta em outro dia e o exemplo é refeito', async () => {
    const booked = await bookFirstSlot(browser.openTab());
    browser.realNow = { date: addDays(TUESDAY.date, 1), minute: 10 * 60 };
    const found = await browser.openTab().booking.findByCode(booked.code);
    expect(found).toMatchObject({ date: booked.date, clientName: 'Pessoa Visitante' });
  });

  it('some quando a demonstração recomeça', async () => {
    const salon = browser.openTab();
    const booked = await bookFirstSlot(salon);
    await salon.demo?.restart();
    await expect(salon.booking.findByCode(booked.code)).rejects.toMatchObject({
      violation: 'code-not-found',
    });
  });
});

describe('mudança de preço no painel', () => {
  it('vale na hora para o site e não mexe no que já estava marcado', async () => {
    const browser = new FakeBrowser();
    const [site, panel] = [browser.openTab(), browser.openTab()];
    const booked = await bookFirstSlot(site);
    const { services } = await panel.loadCatalog();
    const cut = services.find(({ id }) => id === 'corte');
    if (!cut) throw new Error('O exemplo precisa do corte.');

    await panel.staff.saveService({ ...cut, basePriceInCents: 20000 });

    const updated = (await site.loadCatalog()).services.find(({ id }) => id === 'corte');
    expect(updated?.basePriceInCents).toBe(20000);
    expect((await site.booking.findByCode(booked.code)).priceInCents).toBe(booked.priceInCents);
  });
});

describe('navegador que não deixa guardar', () => {
  it('mantém a demonstração funcionando na memória da aba', () => {
    const refuse = () => {
      throw new DOMException('Bloqueado', 'SecurityError');
    };
    const storage = { getItem: refuse, setItem: refuse, removeItem: refuse };
    const store = new BrowserStore<number>(storage, new EventTarget(), 'x');
    store.write(42);
    expect(store.read()).toBe(42);
  });
});
