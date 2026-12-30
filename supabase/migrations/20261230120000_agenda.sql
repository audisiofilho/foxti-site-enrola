-- © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

-- A agenda do Enrola. O banco é a autoridade: refaz preço e tempo, confere as regras da casa e não
-- deixa dois atendimentos se cruzarem. As regras são as de src/domain, e tests/database compara.

create extension if not exists btree_gist with schema extensions;

-- Fora do schema public, o que é interno não aparece na API do Supabase.
create schema salon_private;

-- ---------------------------------------------------------------- Tabelas

-- Quem pode abrir o painel. Ter conta não basta: a pessoa precisa estar aqui.
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.services (
  id text primary key,
  position integer not null default 0,
  name text not null,
  summary text not null default '',
  base_minutes integer not null check (base_minutes > 0),
  extra_minutes_by_length jsonb not null,
  extra_minutes_at_tightest_curl integer not null default 0,
  base_price_in_cents integer not null check (base_price_in_cents >= 0),
  extra_price_by_length_in_cents jsonb not null,
  is_active boolean not null default true
);

create table public.professionals (
  id text primary key,
  position integer not null default 0,
  name text not null,
  about text not null default '',
  hair jsonb not null,
  service_ids text[] not null default '{}',
  -- De monday a saturday: {"startsAt", "endsAt", "lunch"} em minutos do dia, ou null na folga.
  week jsonb not null,
  is_active boolean not null default true
);

create table public.policy (
  only_row boolean primary key default true check (only_row),
  buffer_minutes integer not null check (buffer_minutes >= 0),
  min_notice_minutes integer not null check (min_notice_minutes >= 0),
  max_days_ahead integer not null check (max_days_ahead > 0),
  change_deadline_minutes integer not null check (change_deadline_minutes >= 0),
  late_tolerance_minutes integer not null check (late_tolerance_minutes >= 0)
);

create table public.closures (
  date date primary key,
  reason text not null
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  phone text not null,
  hair jsonb not null,
  salon_note text not null default ''
);
create index clients_by_phone on public.clients (phone);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  client_id uuid not null references public.clients (id),
  professional_id text not null references public.professionals (id),
  service_ids text[] not null check (cardinality(service_ids) > 0),
  hair jsonb not null,
  date date not null,
  starts_at integer not null check (starts_at >= 0),
  ends_at integer not null check (ends_at <= 1440),
  price_in_cents integer not null,
  status text not null default 'confirmed'
    check (status in ('confirmed', 'arrived', 'inService', 'done', 'noShow', 'cancelled')),
  origin text not null check (origin in ('site', 'panel', 'waitlist')),
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  reminded_at timestamptz,
  check (starts_at < ends_at),
  -- A trava: a mesma pessoa não atende duas clientes ao mesmo tempo, nem com cliques juntos.
  constraint appointments_never_overlap exclude using gist (
    professional_id extensions.gist_text_ops with =,
    date extensions.gist_date_ops with =,
    int4range(starts_at, ends_at) with &&
  ) where (status not in ('cancelled', 'noShow'))
);
create index appointments_by_date on public.appointments (date);
create index appointments_by_client on public.appointments (client_id);

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  professional_id text not null references public.professionals (id),
  date date not null,
  starts_at integer not null check (starts_at >= 0),
  ends_at integer not null check (ends_at <= 1440),
  reason text not null default '',
  check (starts_at < ends_at)
);
create index blocks_by_date on public.blocks (date);

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id),
  hair jsonb not null,
  service_ids text[] not null,
  professional_id text references public.professionals (id),
  dates date[] not null,
  periods text[] not null check (periods <@ array['morning', 'afternoon', 'evening']),
  created_at timestamptz not null default now(),
  invited_at timestamptz
);

-- ---------------------------------------------------------------- Regras, sem tocar nas tabelas

create function salon_private.local_now() returns timestamp
language sql stable as $$
  select date_trunc('minute', now() at time zone 'America/Fortaleza')
$$;

/* O instante como o domínio escreve: {"date": "2026-12-30", "minute": 600}. */
create function salon_private.moment(instant timestamptz) returns jsonb
language sql stable as $$
  select case when instant is not null then jsonb_build_object(
    'date', (instant at time zone 'America/Fortaleza')::date,
    'minute', extract(hour from instant at time zone 'America/Fortaleza')::integer * 60
      + extract(minute from instant at time zone 'America/Fortaleza')::integer
  ) end
$$;

create function salon_private.at(day date, minute integer) returns timestamp
language sql immutable as $$ select day + make_interval(mins => minute) $$;

/* Domingo de Páscoa pelo método de Meeus, Jones e Butcher. */
create function salon_private.easter_of(year integer) returns date
language plpgsql immutable as $$
declare
  golden integer := year % 19;
  century integer := year / 100;
  year_of_century integer := year % 100;
  epact integer;
  to_sunday integer;
begin
  epact := (19 * golden + century - century / 4 - (century - (century + 8) / 25 + 1) / 3 + 15) % 30;
  to_sunday := (32 + 2 * (century % 4) + 2 * (year_of_century / 4) - epact - year_of_century % 4) % 7;
  return make_date(year, 3, 22) + epact + to_sunday
    - 7 * ((golden + 11 * epact + 22 * to_sunday) / 451);
end $$;

create function salon_private.is_holiday(day date) returns boolean
language sql immutable as $$
  select to_char(day, 'MM-DD') in (
      '01-01', '03-25', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'
    ) or day = salon_private.easter_of(extract(year from day)::integer) - 2
$$;

/* Nome sem acento e sem maiúscula, para reconhecer a mesma cliente. */
create function salon_private.search_key(name text) returns text
language sql immutable as $$
  select trim(lower(regexp_replace(normalize(name, NFD), '[\u0300-\u036f]', '', 'g')))
$$;

-- ---------------------------------------------------------------- Regras que leem as tabelas

create function salon_private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = auth.uid())
$$;

create type salon_private.quote as (minutes integer, price_in_cents integer);

create function salon_private.quote_services(wanted text[], hair jsonb) returns salon_private.quote
language plpgsql stable set search_path = public, salon_private, pg_temp as $$
declare
  curl_position integer :=
    array_position(array['2A', '2B', '2C', '3A', '3B', '3C', '4A', '4B', '4C'], hair ->> 'type') - 1;
  length text := hair ->> 'length';
  found_services integer;
  total salon_private.quote;
begin
  select count(*),
    sum(ceil((s.base_minutes + (s.extra_minutes_by_length ->> length)::integer
      + s.extra_minutes_at_tightest_curl * curl_position / 8.0) / 15) * 15),
    sum(s.base_price_in_cents + (s.extra_price_by_length_in_cents ->> length)::integer)
  into found_services, total.minutes, total.price_in_cents
  from unnest(wanted) as wish (id) join services s on s.id = wish.id and s.is_active;

  if found_services = 0 or found_services <> cardinality(wanted)
    or total.minutes is null or total.price_in_cents is null then
    raise exception 'service-unavailable';
  end if;
  return total;
end $$;

/* Quem mexe no mesmo dia da mesma pessoa espera a vez, para o respiro também valer sob disputa. */
create function salon_private.wait_turn(professional_id text, day date) returns void
language sql as $$
  select pg_advisory_xact_lock(hashtextextended(professional_id || day::text, 0))
$$;

create type salon_private.slot_rules as (
  buffer_minutes integer, min_notice_minutes integer, max_days_ahead integer
);

create function salon_private.site_rules() returns salon_private.slot_rules
language sql stable as $$
  select row(buffer_minutes, min_notice_minutes, max_days_ahead)::salon_private.slot_rules
  from public.policy
$$;

/* Na recepção não há respiro nem antecedência: quem está no balcão decide. */
create function salon_private.staff_rules() returns salon_private.slot_rules
language sql immutable as $$ select row(0, 0, 365)::salon_private.slot_rules $$;

create function salon_private.assert_slot_free(
  slot jsonb, minutes integer, wanted text[], rules salon_private.slot_rules, ignored_id uuid default null
) returns void
language plpgsql set search_path = public, salon_private, pg_temp as $$
declare
  professional professionals;
  day date := slot ->> 'date';
  from_minute integer := slot ->> 'startsAt';
  taken int4range := int4range(from_minute, from_minute + minutes);
  shift jsonb;
begin
  perform wait_turn(slot ->> 'professionalId', day);
  select * into professional from professionals
    where id = slot ->> 'professionalId' and is_active and service_ids @> wanted;
  shift := nullif(professional.week -> trim(to_char(day, 'FMday')), 'null');

  if shift is null
    or from_minute % 15 <> 0
    or from_minute < (shift ->> 'startsAt')::integer
    or upper(taken) > (shift ->> 'endsAt')::integer
    or (jsonb_typeof(shift -> 'lunch') = 'object' and taken && int4range(
      (shift #>> '{lunch,startsAt}')::integer, (shift #>> '{lunch,endsAt}')::integer))
    or day - local_now()::date > rules.max_days_ahead
    or at(day, from_minute) < local_now() + make_interval(mins => rules.min_notice_minutes)
    or is_holiday(day)
    or exists (select 1 from closures where closures.date = day)
    or exists (select 1 from blocks b where b.professional_id = professional.id and b.date = day
      and int4range(b.starts_at, b.ends_at) && taken)
    or exists (select 1 from appointments a where a.professional_id = professional.id and a.date = day
      and a.id is distinct from ignored_id and a.status not in ('cancelled', 'noShow')
      and int4range(a.starts_at - rules.buffer_minutes, a.ends_at + rules.buffer_minutes) && taken)
  then
    raise exception 'slot-taken';
  end if;
end $$;

create function salon_private.upsert_client(contact jsonb, new_hair jsonb) returns uuid
language plpgsql set search_path = public, salon_private, pg_temp as $$
declare
  clean_name text := trim(regexp_replace(contact ->> 'name', '\s+', ' ', 'g'));
  digits text := regexp_replace(contact ->> 'phone', '\D', '', 'g');
  known_id uuid;
begin
  if char_length(digits) >= 12 and digits like '55%' then digits := substr(digits, 3); end if;
  if clean_name is null or char_length(regexp_replace(clean_name, '[^[:alpha:]]', '', 'g')) < 2
    or char_length(clean_name) > 120
    or digits is null or digits !~ '^[1-9]{2}(9\d{8}|[2-5]\d{7})$' then
    raise exception 'contact-invalid';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('client' || digits, 0));
  update clients set hair = new_hair
    where phone = digits and search_key(name) = search_key(clean_name) returning id into known_id;
  if known_id is null then
    insert into clients (name, phone, hair) values (clean_name, digits, new_hair)
      returning id into known_id;
  end if;
  return known_id;
end $$;

/* Sem 0, 1, I, L e O. Os bytes vêm do gerador criptográfico do Postgres. */
create function salon_private.new_code() returns text
language plpgsql set search_path = public, pg_temp as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  bytes bytea;
  candidate text;
begin
  loop
    bytes := uuid_send(gen_random_uuid());
    select string_agg(substr(alphabet, get_byte(bytes, i) % 31 + 1, 1), '') into candidate
      from generate_series(0, 5) as i;
    exit when not exists (select 1 from appointments where code = candidate);
  end loop;
  return candidate;
end $$;

create function salon_private.book(
  request jsonb, origin text, rules salon_private.slot_rules
) returns public.appointments
language plpgsql set search_path = public, salon_private, pg_temp as $$
declare
  wanted text[] := array(select jsonb_array_elements_text(request -> 'serviceIds'));
  slot jsonb := request -> 'slot';
  quoted quote := quote_services(wanted, request -> 'hair');
  booked appointments;
begin
  perform assert_slot_free(slot, quoted.minutes, wanted, rules);
  insert into appointments (code, client_id, professional_id, service_ids, hair, date, starts_at,
    ends_at, price_in_cents, origin, note)
  values (new_code(), upsert_client(request -> 'contact', request -> 'hair'),
    slot ->> 'professionalId', wanted, request -> 'hair', (slot ->> 'date')::date,
    (slot ->> 'startsAt')::integer, (slot ->> 'startsAt')::integer + quoted.minutes,
    quoted.price_in_cents, origin, trim(coalesce(request ->> 'note', '')))
  returning * into booked;
  return booked;
end $$;

create function salon_private.move(
  item public.appointments, slot jsonb, rules salon_private.slot_rules
) returns void
language plpgsql set search_path = public, salon_private, pg_temp as $$
declare
  minutes integer := item.ends_at - item.starts_at;
begin
  if item.id is null or item.status <> 'confirmed' then raise exception 'appointment-closed'; end if;
  perform assert_slot_free(slot, minutes, item.service_ids, rules, item.id);
  update appointments set
    professional_id = slot ->> 'professionalId',
    date = (slot ->> 'date')::date,
    starts_at = (slot ->> 'startsAt')::integer,
    ends_at = (slot ->> 'startsAt')::integer + minutes,
    -- O lembrete mandado falava do horário antigo.
    reminded_at = null
  where id = item.id;
end $$;

/* O que a cliente vê do próprio atendimento: lista o que sai, para campo novo nascer escondido. */
create function salon_private.client_view(wanted_code text) returns jsonb
language plpgsql set search_path = public, pg_temp as $$
declare
  view jsonb;
begin
  select jsonb_build_object('clientName', c.name, 'code', a.code,
    'professionalId', a.professional_id, 'serviceIds', a.service_ids, 'hair', a.hair,
    'date', a.date, 'startsAt', a.starts_at, 'endsAt', a.ends_at,
    'priceInCents', a.price_in_cents, 'status', a.status, 'note', a.note)
  into view from appointments a join clients c on c.id = a.client_id where a.code = wanted_code;
  if view is null then raise exception 'code-not-found'; end if;
  return view;
end $$;

create function salon_private.staff_view(a public.appointments) returns jsonb
language sql stable as $$
  select jsonb_build_object('id', a.id, 'code', a.code, 'clientId', a.client_id,
    'professionalId', a.professional_id, 'serviceIds', a.service_ids, 'hair', a.hair,
    'date', a.date, 'startsAt', a.starts_at, 'endsAt', a.ends_at,
    'priceInCents', a.price_in_cents, 'status', a.status, 'origin', a.origin, 'note', a.note,
    'createdAt', salon_private.moment(a.created_at),
    'remindedAt', salon_private.moment(a.reminded_at))
$$;

/* Acha e segura o atendimento, se a própria cliente ainda pode mexer nele. */
create function salon_private.own_changeable(wanted_code text) returns public.appointments
language plpgsql set search_path = public, salon_private, pg_temp as $$
declare
  item appointments;
begin
  select * into item from appointments where code = wanted_code for update;
  if item.id is null then raise exception 'code-not-found'; end if;
  if item.status <> 'confirmed' then raise exception 'appointment-closed'; end if;
  if at(item.date, item.starts_at) < local_now()
    + make_interval(mins => (select change_deadline_minutes from policy)) then
    raise exception 'deadline-passed';
  end if;
  return item;
end $$;

create function salon_private.assert_staff() returns void
language plpgsql stable as $$
begin
  if not salon_private.is_staff() then
    raise exception 'only-staff' using errcode = 'insufficient_privilege';
  end if;
end $$;

create function salon_private.keep_block_off_appointments() returns trigger
language plpgsql security definer set search_path = public, salon_private, pg_temp as $$
begin
  perform wait_turn(new.professional_id, new.date);
  if exists (select 1 from appointments a
    where a.professional_id = new.professional_id and a.date = new.date
      and a.status not in ('cancelled', 'noShow')
      and int4range(a.starts_at, a.ends_at) && int4range(new.starts_at, new.ends_at)) then
    raise exception 'block-over-appointment';
  end if;
  return new;
end $$;

create trigger blocks_never_cover_appointments before insert or update on public.blocks
  for each row execute function salon_private.keep_block_off_appointments();

-- ---------------------------------------------------------------- O que o visitante pode chamar

create function public.load_catalog() returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'services', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name,
        'summary', summary, 'baseMinutes', base_minutes,
        'extraMinutesByLength', extra_minutes_by_length,
        'extraMinutesAtTightestCurl', extra_minutes_at_tightest_curl,
        'basePriceInCents', base_price_in_cents,
        'extraPriceByLengthInCents', extra_price_by_length_in_cents,
        'isActive', is_active) order by position, name), '[]') from services),
    'professionals', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name,
        'about', about, 'hair', hair, 'serviceIds', service_ids, 'week', week,
        'isActive', is_active) order by position, name), '[]') from professionals),
    'policy', (select jsonb_build_object('bufferMinutes', buffer_minutes,
        'minNoticeMinutes', min_notice_minutes, 'maxDaysAhead', max_days_ahead,
        'changeDeadlineMinutes', change_deadline_minutes,
        'lateToleranceMinutes', late_tolerance_minutes) from policy),
    'closures', (select coalesce(jsonb_agg(jsonb_build_object('date', date, 'reason', reason)
        order by date), '[]') from closures))
$$;

create function public.busy_periods(from_date date, to_date date) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('professionalId', professional_id, 'date', date,
    'startsAt', starts_at, 'endsAt', ends_at, 'kind', kind)), '[]')
  from (
    select professional_id, date, starts_at, ends_at, 'appointment' as kind from appointments
      where status not in ('cancelled', 'noShow')
    union all
    select professional_id, date, starts_at, ends_at, 'block' from blocks
  ) as busy
  where date between from_date and to_date
$$;

create function public.book_appointment(request jsonb) returns jsonb
language plpgsql security definer set search_path = public, salon_private, pg_temp as $$
begin
  return client_view((book(request, 'site', site_rules())).code);
end $$;

create function public.find_appointment(code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select salon_private.client_view(code)
$$;

create function public.reschedule_appointment(code text, slot jsonb) returns jsonb
language plpgsql security definer set search_path = public, salon_private, pg_temp as $$
begin
  perform move(own_changeable(code), slot, site_rules());
  return client_view(code);
end $$;

create function public.cancel_appointment(code text) returns jsonb
language plpgsql security definer set search_path = public, salon_private, pg_temp as $$
declare
  item appointments := own_changeable(code);
begin
  update appointments set status = 'cancelled' where id = item.id;
  return client_view(code);
end $$;

create function public.join_waitlist(request jsonb) returns void
language plpgsql security definer set search_path = public, salon_private, pg_temp as $$
declare
  wanted text[] := array(select jsonb_array_elements_text(request -> 'serviceIds'));
  days date[] := array(select jsonb_array_elements_text(request -> 'dates')::date);
  parts text[] := array(select jsonb_array_elements_text(request -> 'periods'));
begin
  if cardinality(wanted) = 0 or cardinality(days) = 0 or cardinality(parts) = 0 then
    raise exception 'waitlist-incomplete';
  end if;
  perform quote_services(wanted, request -> 'hair');
  insert into waitlist (client_id, hair, service_ids, professional_id, dates, periods)
  values (upsert_client(request -> 'contact', request -> 'hair'), request -> 'hair', wanted,
    request ->> 'professionalId', days, parts);
end $$;

-- ---------------------------------------------------------------- O que só a equipe pode chamar

create function public.is_staff() returns boolean
language sql stable as $$ select salon_private.is_staff() $$;

create function public.load_records(from_date date, to_date date) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'clients', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name,
        'phone', phone, 'hair', hair, 'salonNote', salon_note) order by name), '[]') from clients),
    'appointments', (select coalesce(jsonb_agg(salon_private.staff_view(a)
        order by date, starts_at), '[]') from appointments a where date between from_date and to_date),
    'blocks', (select coalesce(jsonb_agg(jsonb_build_object('id', id,
        'professionalId', professional_id, 'date', date, 'startsAt', starts_at,
        'endsAt', ends_at, 'reason', reason)), '[]') from blocks where date between from_date and to_date),
    'waitlist', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'clientId', client_id,
        'hair', hair, 'serviceIds', service_ids, 'professionalId', professional_id,
        'dates', dates, 'periods', periods, 'createdAt', salon_private.moment(created_at),
        'invitedAt', salon_private.moment(invited_at)) order by created_at), '[]') from waitlist))
$$;

create function public.staff_book(request jsonb) returns jsonb
language plpgsql security definer set search_path = public, salon_private, pg_temp as $$
begin
  perform assert_staff();
  return staff_view(book(request, 'panel', staff_rules()));
end $$;

create function public.staff_reschedule(appointment_id uuid, slot jsonb) returns void
language plpgsql security definer set search_path = public, salon_private, pg_temp as $$
declare
  item appointments;
begin
  perform assert_staff();
  select * into item from appointments where id = appointment_id for update;
  perform move(item, slot, staff_rules());
end $$;

create function public.change_status(appointment_id uuid, next text) returns void
language plpgsql security definer set search_path = public, salon_private, pg_temp as $$
declare
  item appointments;
  is_possible boolean;
begin
  perform assert_staff();
  select * into item from appointments where id = appointment_id for update;
  is_possible := case item.status
    when 'confirmed' then next in ('arrived', 'noShow', 'cancelled')
    when 'arrived' then next in ('inService', 'confirmed', 'cancelled')
    when 'inService' then next in ('done', 'arrived')
    when 'noShow' then next = 'arrived'
    else false end
    and (next <> 'arrived' or item.date = local_now()::date)
    and (next <> 'noShow' or at(item.date, item.starts_at) <= local_now());
  if not is_possible then raise exception 'transition-not-allowed'; end if;
  update appointments set status = next where id = item.id;
end $$;

create function public.book_from_waitlist(entry_id uuid, slot jsonb) returns jsonb
language plpgsql security definer set search_path = public, salon_private, pg_temp as $$
declare
  request jsonb;
begin
  perform assert_staff();
  delete from waitlist w using clients c where w.id = entry_id and c.id = w.client_id
  returning jsonb_build_object('contact', jsonb_build_object('name', c.name, 'phone', c.phone),
    'hair', w.hair, 'serviceIds', w.service_ids, 'slot', slot) into request;
  return staff_view(book(request, 'waitlist', staff_rules()));
end $$;

create function public.mark_reminded(appointment_id uuid, is_reminded boolean) returns void
language sql set search_path = public, pg_temp as $$
  update appointments set reminded_at = case when is_reminded then now() end where id = appointment_id
$$;

create function public.add_block(block jsonb) returns void
language sql set search_path = public, pg_temp as $$
  insert into blocks (professional_id, date, starts_at, ends_at, reason) values (
    block ->> 'professionalId', (block ->> 'date')::date, (block ->> 'startsAt')::integer,
    (block ->> 'endsAt')::integer, block ->> 'reason')
$$;

create function public.remove_block(block_id uuid) returns void
language sql set search_path = public, pg_temp as $$ delete from blocks where id = block_id $$;

create function public.mark_invited(entry_id uuid) returns void
language sql set search_path = public, pg_temp as $$
  update waitlist set invited_at = now() where id = entry_id
$$;

create function public.remove_from_waitlist(entry_id uuid) returns void
language sql set search_path = public, pg_temp as $$ delete from waitlist where id = entry_id $$;

create function public.save_client(client jsonb) returns void
language sql set search_path = public, pg_temp as $$
  update clients set name = client ->> 'name', phone = client ->> 'phone',
    hair = client -> 'hair', salon_note = client ->> 'salonNote'
  where id = (client ->> 'id')::uuid
$$;

create function public.save_service(service jsonb) returns void
language sql set search_path = public, pg_temp as $$
  update services set name = service ->> 'name', summary = service ->> 'summary',
    base_minutes = (service ->> 'baseMinutes')::integer,
    extra_minutes_by_length = service -> 'extraMinutesByLength',
    extra_minutes_at_tightest_curl = (service ->> 'extraMinutesAtTightestCurl')::integer,
    base_price_in_cents = (service ->> 'basePriceInCents')::integer,
    extra_price_by_length_in_cents = service -> 'extraPriceByLengthInCents',
    is_active = (service ->> 'isActive')::boolean
  where id = service ->> 'id'
$$;

create function public.save_professional(professional jsonb) returns void
language sql set search_path = public, pg_temp as $$
  update professionals set name = professional ->> 'name', about = professional ->> 'about',
    hair = professional -> 'hair', week = professional -> 'week',
    service_ids = array(select jsonb_array_elements_text(professional -> 'serviceIds')),
    is_active = (professional ->> 'isActive')::boolean
  where id = professional ->> 'id'
$$;

create function public.save_policy(rules jsonb) returns void
language sql set search_path = public, pg_temp as $$
  update policy set buffer_minutes = (rules ->> 'bufferMinutes')::integer,
    min_notice_minutes = (rules ->> 'minNoticeMinutes')::integer,
    max_days_ahead = (rules ->> 'maxDaysAhead')::integer,
    change_deadline_minutes = (rules ->> 'changeDeadlineMinutes')::integer,
    late_tolerance_minutes = (rules ->> 'lateToleranceMinutes')::integer
  where only_row
$$;

create function public.save_closures(days jsonb) returns void
language plpgsql set search_path = public, pg_temp as $$
begin
  delete from closures where true;
  insert into closures (date, reason)
    select date, reason from jsonb_to_recordset(days) as item (date date, reason text);
end $$;

-- ---------------------------------------------------------------- Quem pode o quê

alter table public.staff enable row level security;
alter table public.services enable row level security;
alter table public.professionals enable row level security;
alter table public.policy enable row level security;
alter table public.closures enable row level security;
alter table public.clients enable row level security;
alter table public.appointments enable row level security;
alter table public.blocks enable row level security;
alter table public.waitlist enable row level security;

create policy "todos leem os serviços" on public.services for select using (true);
create policy "todos leem a equipe" on public.professionals for select using (true);
create policy "todos leem as regras" on public.policy for select using (true);
create policy "todos leem os fechamentos" on public.closures for select using (true);

create policy "a equipe muda os serviços" on public.services
  for update to authenticated using ((select salon_private.is_staff()));
create policy "a equipe muda a equipe" on public.professionals
  for update to authenticated using ((select salon_private.is_staff()));
create policy "a equipe muda as regras" on public.policy
  for update to authenticated using ((select salon_private.is_staff()));
create policy "a equipe muda os fechamentos" on public.closures
  for all to authenticated using ((select salon_private.is_staff()));
create policy "a equipe cuida das fichas" on public.clients
  for all to authenticated using ((select salon_private.is_staff()));
create policy "a equipe cuida da agenda" on public.appointments
  for all to authenticated using ((select salon_private.is_staff()));
create policy "a equipe cuida dos bloqueios" on public.blocks
  for all to authenticated using ((select salon_private.is_staff()));
create policy "a equipe cuida da lista de espera" on public.waitlist
  for all to authenticated using ((select salon_private.is_staff()));

-- O Supabase abre tudo por padrão. Aqui fecha tudo e abre só o necessário.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema salon_private from public;

grant select on public.services, public.professionals, public.policy, public.closures
  to anon, authenticated;
grant update on public.services, public.professionals, public.policy to authenticated;
grant insert, delete on public.closures to authenticated;
grant select, update on public.clients to authenticated;
-- Situação, horário e preço só mudam pelas funções, que conferem a regra.
grant select, update (reminded_at) on public.appointments to authenticated;
grant select, insert, delete on public.blocks to authenticated;
grant select, update, delete on public.waitlist to authenticated;

grant execute on function
  public.load_catalog(), public.busy_periods(date, date), public.book_appointment(jsonb),
  public.find_appointment(text), public.reschedule_appointment(text, jsonb),
  public.cancel_appointment(text), public.join_waitlist(jsonb)
  to anon, authenticated;
grant execute on function
  public.is_staff(), public.load_records(date, date), public.staff_book(jsonb),
  public.staff_reschedule(uuid, jsonb), public.change_status(uuid, text),
  public.book_from_waitlist(uuid, jsonb), public.mark_reminded(uuid, boolean),
  public.add_block(jsonb), public.remove_block(uuid), public.mark_invited(uuid),
  public.remove_from_waitlist(uuid), public.save_client(jsonb), public.save_service(jsonb),
  public.save_professional(jsonb), public.save_policy(jsonb), public.save_closures(jsonb)
  to authenticated;
grant usage on schema salon_private to authenticated;
grant execute on function salon_private.is_staff(), salon_private.moment(timestamptz),
  salon_private.staff_view(public.appointments) to authenticated;

-- O painel recebe as mudanças na hora. O RLS vale aqui também: visitante não recebe nada da agenda.
alter publication supabase_realtime add table
  public.services, public.professionals, public.policy, public.closures,
  public.clients, public.appointments, public.blocks, public.waitlist;
