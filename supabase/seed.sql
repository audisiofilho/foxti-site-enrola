-- © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

-- O mesmo catálogo da demonstração, para começar com o salão montado. Depois, mude tudo no painel.

insert into public.policy (buffer_minutes, min_notice_minutes, max_days_ahead,
  change_deadline_minutes, late_tolerance_minutes)
values (15, 120, 45, 720, 15);

insert into public.services (position, id, name, summary, base_minutes, extra_minutes_by_length,
  extra_minutes_at_tightest_curl, base_price_in_cents, extra_price_by_length_in_cents)
values
  (0, 'corte', 'Corte com finalização', 'Corte a seco, cacho por cacho. Depois lava, define e seca.',
    60, '{"short":0,"medium":10,"long":25,"extraLong":40}', 45,
    9000, '{"short":0,"medium":2000,"long":4000,"extraLong":6000}'),
  (1, 'finalizacao', 'Finalização', 'Lava, define e seca do jeito que você usa no dia a dia.',
    45, '{"short":0,"medium":10,"long":20,"extraLong":35}', 35,
    6000, '{"short":0,"medium":1000,"long":2500,"extraLong":4000}'),
  (2, 'hidratacao', 'Hidratação', 'Máscara com touca térmica, para devolver água ao fio.',
    30, '{"short":0,"medium":5,"long":10,"extraLong":20}', 15,
    5500, '{"short":0,"medium":1000,"long":2000,"extraLong":3500}'),
  (3, 'reconstrucao', 'Reconstrução', 'Repõe massa em cabelo que passou por química ou descoloração.',
    45, '{"short":0,"medium":10,"long":15,"extraLong":25}', 15,
    8500, '{"short":0,"medium":1500,"long":3000,"extraLong":4500}'),
  (4, 'raiz', 'Cor na raiz', 'Cobre a raiz que cresceu e iguala o tom.',
    75, '{"short":0,"medium":10,"long":20,"extraLong":30}', 20,
    11000, '{"short":0,"medium":1000,"long":2000,"extraLong":3000}'),
  (5, 'luzes', 'Luzes', 'Fios claros abertos à mão, sem perder a curvatura.',
    150, '{"short":0,"medium":20,"long":45,"extraLong":60}', 30,
    26000, '{"short":0,"medium":6000,"long":12000,"extraLong":18000}'),
  (6, 'transicao', 'Corte de transição', 'Tira a parte com química e dá forma ao seu cabelo natural.',
    60, '{"short":0,"medium":15,"long":25,"extraLong":30}', 30,
    10000, '{"short":0,"medium":2000,"long":3000,"extraLong":4000}'),
  (7, 'tranca', 'Trança nagô', 'Trança rente à cabeça, com o desenho que você escolher.',
    90, '{"short":0,"medium":20,"long":40,"extraLong":60}', 0,
    12000, '{"short":0,"medium":2000,"long":4000,"extraLong":6000}'),
  (8, 'penteado', 'Penteado', 'Para festa, formatura e casamento, solto ou preso.',
    60, '{"short":0,"medium":10,"long":20,"extraLong":30}', 20,
    11000, '{"short":0,"medium":1000,"long":2000,"extraLong":3000}'),
  (9, 'franja', 'Acerto de franja', 'Só a frente, entre um corte e outro.',
    15, '{"short":0,"medium":0,"long":0,"extraLong":0}', 10,
    3000, '{"short":0,"medium":0,"long":0,"extraLong":0}');

insert into public.professionals (position, id, name, about, hair, service_ids, week)
values
  (0, 'luzia', 'Luzia', 'Abriu o salão. Corta a seco e cuida da cor.',
    '{"type":"3A","length":"long"}', '{corte,finalizacao,transicao,raiz,luzes,franja}', '{
      "monday": null,
      "tuesday": {"startsAt":540,"endsAt":1080,"lunch":{"startsAt":720,"endsAt":780}},
      "wednesday": {"startsAt":540,"endsAt":1080,"lunch":{"startsAt":720,"endsAt":780}},
      "thursday": {"startsAt":540,"endsAt":1080,"lunch":{"startsAt":720,"endsAt":780}},
      "friday": {"startsAt":540,"endsAt":1080,"lunch":{"startsAt":720,"endsAt":780}},
      "saturday": {"startsAt":480,"endsAt":840,"lunch":null}
    }'),
  (1, 'dandara', 'Dandara', 'Trança, penteado e corte. Conhece crespo por dentro e por fora.',
    '{"type":"4C","length":"long"}', '{corte,finalizacao,hidratacao,transicao,tranca,penteado}', '{
      "monday": {"startsAt":540,"endsAt":1080,"lunch":{"startsAt":780,"endsAt":840}},
      "tuesday": {"startsAt":540,"endsAt":1080,"lunch":{"startsAt":780,"endsAt":840}},
      "wednesday": {"startsAt":540,"endsAt":1080,"lunch":{"startsAt":780,"endsAt":840}},
      "thursday": null,
      "friday": {"startsAt":540,"endsAt":1080,"lunch":{"startsAt":780,"endsAt":840}},
      "saturday": {"startsAt":480,"endsAt":960,"lunch":{"startsAt":720,"endsAt":780}}
    }'),
  (2, 'iara', 'Iara', 'Tratamento e cor. Fica até mais tarde, para quem sai do trabalho.',
    '{"type":"2B","length":"long"}', '{finalizacao,hidratacao,reconstrucao,raiz,luzes,penteado}', '{
      "monday": {"startsAt":720,"endsAt":1200,"lunch":{"startsAt":960,"endsAt":990}},
      "tuesday": {"startsAt":720,"endsAt":1200,"lunch":{"startsAt":960,"endsAt":990}},
      "wednesday": {"startsAt":720,"endsAt":1200,"lunch":{"startsAt":960,"endsAt":990}},
      "thursday": {"startsAt":720,"endsAt":1200,"lunch":{"startsAt":960,"endsAt":990}},
      "friday": {"startsAt":720,"endsAt":1200,"lunch":{"startsAt":960,"endsAt":990}},
      "saturday": null
    }'),
  (3, 'caique', 'Caíque', 'Corte, franja e transição. Explica como cuidar em casa.',
    '{"type":"3C","length":"short"}', '{corte,finalizacao,hidratacao,reconstrucao,transicao,franja}', '{
      "monday": {"startsAt":600,"endsAt":1140,"lunch":{"startsAt":840,"endsAt":900}},
      "tuesday": null,
      "wednesday": {"startsAt":600,"endsAt":1140,"lunch":{"startsAt":840,"endsAt":900}},
      "thursday": {"startsAt":600,"endsAt":1140,"lunch":{"startsAt":840,"endsAt":900}},
      "friday": {"startsAt":600,"endsAt":1140,"lunch":{"startsAt":840,"endsAt":900}},
      "saturday": {"startsAt":480,"endsAt":960,"lunch":{"startsAt":720,"endsAt":780}}
    }');
