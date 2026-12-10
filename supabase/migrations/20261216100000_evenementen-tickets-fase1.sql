-- Evenementen, tickets en arrangementen, fase 1 (docs/plan-thematische-reizen.md).
--
-- Een organisator zet een evenement met edities online. Per editie zijn er
-- capaciteitspools (die echt blokkeren), ticketsoorten met prijs en voorraad,
-- opties als upsell en kortingscodes. Een gast plaatst een bestelling met
-- regels; na betaling (Mollie of overschrijving op de factuur) worden tickets
-- met QR-code uitgegeven. Onder elke editie hangt een gewoon project
-- (program_requests, herkomst 'evenement') zodat Werkbank, partners, inkoop
-- en commissies blijven werken. Logies en allotments komen in fase 2.
--
-- Alle tabellen: RLS aan, admins beheren alles, service_role alles (de edge
-- functions), anon leest alleen via de twee publieke views en de
-- verkoopstand-functie.

-- 1. Organisatoren ----------------------------------------------------------------

create table if not exists public.organisatoren (
  id uuid primary key default gen_random_uuid(),
  naam text not null,
  slug text not null unique,
  logo_url text,
  kleur text,
  afzender_naam text,
  antwoord_email text,
  telefoon text,
  website text,
  voorwaarden_tekst text,
  voorwaarden_url text,
  -- bureau: Bureau Vlieland verkoopt (model A). organisator: de organisator
  -- verkoopt in eigen naam (model B, fase 3). Fase 1 bouwt alleen 'bureau'.
  verkoopmodel text not null default 'bureau' check (verkoopmodel in ('bureau', 'organisator')),
  partner_id text references public.partners(id) on delete set null,
  -- Vergoeding van Bureau Vlieland als percentage van de ticket- en optieomzet
  -- (besluit 3: commissie). Voor Bureau Vlieland zelf 0.
  commissie_percentage numeric not null default 0,
  actief boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.organisatoren is 'Wie een evenement organiseert en in wiens naam de gast bevestigingen krijgt.';

grant select, insert, update, delete on public.organisatoren to authenticated;
grant all on public.organisatoren to service_role;
alter table public.organisatoren enable row level security;
create policy "Admins beheren organisatoren" on public.organisatoren for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create trigger trg_organisatoren_updated_at before update on public.organisatoren
  for each row execute function public.update_updated_at_column();

insert into public.organisatoren (naam, slug, afzender_naam, antwoord_email, telefoon, website, verkoopmodel, commissie_percentage)
values ('Bureau Vlieland', 'bureau-vlieland', 'Bureau Vlieland', 'hallo@bureauvlieland.nl', '0562 700 208', 'https://bureauvlieland.nl', 'bureau', 0)
on conflict (slug) do nothing;

-- 2. Evenementen ------------------------------------------------------------------

create table if not exists public.evenementen (
  id uuid primary key default gen_random_uuid(),
  organisator_id uuid not null references public.organisatoren(id) on delete restrict,
  titel text not null,
  slug text not null unique,
  soort text not null default 'overig' check (soort in ('festival', 'culinair', 'sportief', 'reis', 'workshop', 'overig')),
  thema text,
  korte_tekst text,
  -- Verhaalvelden zoals de voorbeeldprogramma's: hook, story, highlights[],
  -- for_whom, vibe, practical.
  verhaal jsonb not null default '{}'::jsonb,
  afbeelding_url text,
  afbeeldingen jsonb not null default '[]'::jsonb,
  inbegrepen jsonb not null default '[]'::jsonb,
  niet_inbegrepen jsonb not null default '[]'::jsonb,
  faq jsonb not null default '[]'::jsonb,
  -- {naam, tekst, foto_url}: het gezicht van het evenement.
  begeleider jsonb,
  status text not null default 'concept' check (status in ('concept', 'gepubliceerd', 'gearchiveerd')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists evenementen_organisator_idx on public.evenementen (organisator_id);

grant select, insert, update, delete on public.evenementen to authenticated;
grant all on public.evenementen to service_role;
alter table public.evenementen enable row level security;
create policy "Admins beheren evenementen" on public.evenementen for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create trigger trg_evenementen_updated_at before update on public.evenementen
  for each row execute function public.update_updated_at_column();

-- 3. Edities ----------------------------------------------------------------------

create table if not exists public.edities (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.evenementen(id) on delete cascade,
  naam text,
  begin_datum date not null,
  eind_datum date not null,
  verkoop_open timestamptz,
  verkoop_sluit timestamptz,
  -- concept en afgelast zijn handmatig; open/gesloten worden daarnaast
  -- afgeleid uit het verkoopvenster en de pools (src/lib/evenementen/editieStatus.ts).
  status text not null default 'concept' check (status in ('concept', 'open', 'gesloten', 'afgelast')),
  -- Besluit 12: altijd invulbaar, 0 betekent geen besluitdatum.
  min_deelnemers integer not null default 0,
  besluitdatum date,
  programma_zichtbaar_vanaf date,
  -- Vrij schema, bijvoorbeeld de filmblokken A en B per dag.
  schema jsonb not null default '[]'::jsonb,
  -- Besluit 8: de bootkorting is optioneel. Eén code voor iedereen, of een
  -- lijst unieke codes die één voor één worden uitgegeven.
  doeksen_code text,
  doeksen_codes text[] not null default '{}',
  doeksen_tekst text,
  vraag_boot boolean not null default false,
  project_id uuid references public.program_requests(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint edities_datums_check check (eind_datum >= begin_datum)
);
create index if not exists edities_evenement_idx on public.edities (evenement_id, begin_datum);

grant select, insert, update, delete on public.edities to authenticated;
grant all on public.edities to service_role;
alter table public.edities enable row level security;
create policy "Admins beheren edities" on public.edities for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create trigger trg_edities_updated_at before update on public.edities
  for each row execute function public.update_updated_at_column();

-- 4. Capaciteitspools, ticketsoorten, opties, kortingscodes ---------------------------

create table if not exists public.capaciteitspools (
  id uuid primary key default gen_random_uuid(),
  editie_id uuid not null references public.edities(id) on delete cascade,
  naam text not null,
  maximum integer not null check (maximum >= 0),
  buffer integer not null default 0 check (buffer >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists capaciteitspools_editie_idx on public.capaciteitspools (editie_id);
grant select, insert, update, delete on public.capaciteitspools to authenticated;
grant all on public.capaciteitspools to service_role;
alter table public.capaciteitspools enable row level security;
create policy "Admins beheren pools" on public.capaciteitspools for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create table if not exists public.ticketsoorten (
  id uuid primary key default gen_random_uuid(),
  editie_id uuid not null references public.edities(id) on delete cascade,
  naam text not null,
  omschrijving text,
  prijs numeric not null default 0 check (prijs >= 0),
  btw_tarief numeric not null default 9,
  pool_id uuid references public.capaciteitspools(id) on delete set null,
  maximum integer check (maximum is null or maximum >= 0),
  verkoop_open timestamptz,
  verkoop_sluit timestamptz,
  min_per_bestelling integer not null default 1 check (min_per_bestelling >= 1),
  max_per_bestelling integer not null default 10 check (max_per_bestelling >= 1),
  zichtbaarheid text not null default 'openbaar' check (zichtbaarheid in ('openbaar', 'met_code')),
  -- Fase 2: een ticketsoort met logies is een arrangement.
  bevat_logies boolean not null default false,
  nachten integer,
  aankomst_standaard date,
  vertrek_standaard date,
  annuleringsregels jsonb not null default '{}'::jsonb,
  actief boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ticketsoorten_editie_idx on public.ticketsoorten (editie_id, sort_order);
grant select, insert, update, delete on public.ticketsoorten to authenticated;
grant all on public.ticketsoorten to service_role;
alter table public.ticketsoorten enable row level security;
create policy "Admins beheren ticketsoorten" on public.ticketsoorten for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create trigger trg_ticketsoorten_updated_at before update on public.ticketsoorten
  for each row execute function public.update_updated_at_column();

create table if not exists public.opties (
  id uuid primary key default gen_random_uuid(),
  editie_id uuid not null references public.edities(id) on delete cascade,
  naam text not null,
  omschrijving text,
  prijs numeric not null default 0 check (prijs >= 0),
  btw_tarief numeric not null default 21,
  per text not null default 'persoon' check (per in ('persoon', 'bestelling')),
  pool_id uuid references public.capaciteitspools(id) on delete set null,
  block_id text references public.building_blocks(id) on delete set null,
  dag date,
  tijd time,
  alleen_met_code boolean not null default false,
  actief boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists opties_editie_idx on public.opties (editie_id, sort_order);
grant select, insert, update, delete on public.opties to authenticated;
grant all on public.opties to service_role;
alter table public.opties enable row level security;
create policy "Admins beheren opties" on public.opties for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create trigger trg_opties_updated_at before update on public.opties
  for each row execute function public.update_updated_at_column();

create table if not exists public.kortingscodes (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.evenementen(id) on delete cascade,
  -- Leeg: geldt voor alle edities van het evenement.
  editie_id uuid references public.edities(id) on delete cascade,
  code text not null,
  soort text not null check (soort in ('percentage', 'bedrag', 'ticketsoort_zichtbaar', 'optie_gratis')),
  waarde numeric,
  -- {"ticketsoorten": [uuid], "opties": [uuid]}; leeg betekent alle.
  geldig_voor jsonb not null default '{"ticketsoorten": [], "opties": []}'::jsonb,
  max_gebruik integer,
  gebruikt integer not null default 0,
  geldig_van timestamptz,
  geldig_tot timestamptz,
  actief boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists kortingscodes_code_per_evenement_idx on public.kortingscodes (evenement_id, upper(code));
grant select, insert, update, delete on public.kortingscodes to authenticated;
grant all on public.kortingscodes to service_role;
alter table public.kortingscodes enable row level security;
create policy "Admins beheren kortingscodes" on public.kortingscodes for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- 5. Bestellingen, regels, tickets, betalingen ----------------------------------------

create table if not exists public.bestelnummer_reeksen (
  jaar_maand text primary key,
  last_seq integer not null default 0
);
grant all on public.bestelnummer_reeksen to service_role;
alter table public.bestelnummer_reeksen enable row level security;

create or replace function public.next_bestelnummer()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ym text := to_char(now(), 'YYMM');
  v_seq integer;
begin
  insert into public.bestelnummer_reeksen (jaar_maand, last_seq)
  values (v_ym, 1)
  on conflict (jaar_maand) do update set last_seq = public.bestelnummer_reeksen.last_seq + 1
  returning last_seq into v_seq;
  return 'BE-' || v_ym || '-' || lpad(v_seq::text, 4, '0');
end;
$$;
revoke all on function public.next_bestelnummer() from public, anon, authenticated;

create table if not exists public.bestellingen (
  id uuid primary key default gen_random_uuid(),
  editie_id uuid not null references public.edities(id) on delete restrict,
  nummer text unique,
  koper_naam text not null,
  koper_email text not null,
  koper_telefoon text,
  koper_adres jsonb,
  aantal_personen integer not null default 0,
  status text not null default 'gereserveerd'
    check (status in ('gereserveerd', 'wacht_op_betaling', 'betaald', 'geannuleerd', 'terugbetaald', 'vervallen')),
  gereserveerd_tot timestamptz,
  betaaltermijn_tot timestamptz,
  herinnerd_op timestamptz,
  totaal numeric not null default 0,
  korting numeric not null default 0,
  kortingscode_id uuid references public.kortingscodes(id) on delete set null,
  voorwaarden_akkoord_at timestamptz,
  handtekening_naam text,
  portaal_token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  bron text not null default 'site',
  factuur_id uuid references public.bureau_invoices(id) on delete set null,
  organisator_snapshot jsonb,
  dieet text,
  opmerkingen text,
  boot_antwoord text,
  doeksen_code text,
  betaald_at timestamptz,
  geannuleerd_at timestamptz,
  annuleringsreden text,
  tickets_verzonden_at timestamptz,
  namen_gevraagd_at timestamptz,
  ip text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bestellingen_editie_idx on public.bestellingen (editie_id, status);
create index if not exists bestellingen_email_idx on public.bestellingen (lower(koper_email));
grant select, insert, update, delete on public.bestellingen to authenticated;
grant all on public.bestellingen to service_role;
alter table public.bestellingen enable row level security;
create policy "Admins beheren bestellingen" on public.bestellingen for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create trigger trg_bestellingen_updated_at before update on public.bestellingen
  for each row execute function public.update_updated_at_column();

create or replace function public.set_bestelnummer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.nummer is null then
    new.nummer := public.next_bestelnummer();
  end if;
  return new;
end;
$$;
drop trigger if exists trg_bestellingen_nummer on public.bestellingen;
create trigger trg_bestellingen_nummer before insert on public.bestellingen
  for each row execute function public.set_bestelnummer();

create table if not exists public.bestelregels (
  id uuid primary key default gen_random_uuid(),
  bestelling_id uuid not null references public.bestellingen(id) on delete cascade,
  soort text not null check (soort in ('ticket', 'kamer', 'optie', 'korting')),
  ticketsoort_id uuid references public.ticketsoorten(id) on delete set null,
  optie_id uuid references public.opties(id) on delete set null,
  pool_id uuid references public.capaciteitspools(id) on delete set null,
  omschrijving text not null,
  aantal integer not null default 1,
  prijs_per_stuk numeric not null default 0,
  btw_tarief numeric not null default 9,
  bedrag numeric not null default 0,
  nachten integer,
  -- Besluit 11: verkoper per regel, zodat ticket en verblijf elk in naam van
  -- hun eigen leverancier staan.
  verkoper text not null default 'organisator' check (verkoper in ('organisator', 'partner')),
  sort_order integer not null default 0
);
create index if not exists bestelregels_bestelling_idx on public.bestelregels (bestelling_id);
create index if not exists bestelregels_pool_idx on public.bestelregels (pool_id) where pool_id is not null;
grant select, insert, update, delete on public.bestelregels to authenticated;
grant all on public.bestelregels to service_role;
alter table public.bestelregels enable row level security;
create policy "Admins beheren bestelregels" on public.bestelregels for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  bestelling_id uuid not null references public.bestellingen(id) on delete cascade,
  bestelregel_id uuid references public.bestelregels(id) on delete set null,
  ticketsoort_id uuid references public.ticketsoorten(id) on delete set null,
  naam text,
  code text not null unique default upper(encode(extensions.gen_random_bytes(6), 'hex')),
  status text not null default 'geldig' check (status in ('geldig', 'gebruikt', 'geannuleerd')),
  gebruikt_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists tickets_bestelling_idx on public.tickets (bestelling_id);
grant select, insert, update, delete on public.tickets to authenticated;
grant all on public.tickets to service_role;
alter table public.tickets enable row level security;
create policy "Admins beheren tickets" on public.tickets for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create table if not exists public.betalingen (
  id uuid primary key default gen_random_uuid(),
  factuur_id uuid references public.bureau_invoices(id) on delete set null,
  bestelling_id uuid not null references public.bestellingen(id) on delete cascade,
  provider text not null check (provider in ('mollie', 'bank')),
  provider_id text,
  bedrag numeric not null,
  methode text,
  status text not null default 'open',
  checkout_url text,
  aangemaakt_at timestamptz not null default now(),
  betaald_at timestamptz,
  terugbetaald_bedrag numeric not null default 0,
  laatste_webhook_at timestamptz,
  ruwe_status jsonb
);
create index if not exists betalingen_bestelling_idx on public.betalingen (bestelling_id);
create unique index if not exists betalingen_provider_id_idx on public.betalingen (provider, provider_id) where provider_id is not null;
grant select, insert, update, delete on public.betalingen to authenticated;
grant all on public.betalingen to service_role;
alter table public.betalingen enable row level security;
create policy "Admins beheren betalingen" on public.betalingen for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- 6. Koppelingen met het bestaande ------------------------------------------------------

alter table public.bureau_invoices add column if not exists bestelling_id uuid references public.bestellingen(id) on delete set null;
comment on column public.bureau_invoices.bestelling_id is 'De bestelling (evenementenmodule) waarvoor deze factuur is gemaakt; null bij gewone projectfacturen.';
create index if not exists bureau_invoices_bestelling_idx on public.bureau_invoices (bestelling_id) where bestelling_id is not null;

alter table public.program_participants add column if not exists bestelling_id uuid references public.bestellingen(id) on delete cascade;

-- 7. Verkoopstand (publiek leesbaar, zonder de bestellingen zelf te tonen) ---------------

create or replace function public.editie_verkoopstand(p_editie_id uuid)
returns table (soort text, ref_id uuid, verkocht bigint, gereserveerd bigint)
language sql
stable
security definer
set search_path = public
as $$
  with actief as (
    select r.pool_id, r.ticketsoort_id, r.optie_id, r.aantal, b.status, b.gereserveerd_tot
    from public.bestelregels r
    join public.bestellingen b on b.id = r.bestelling_id
    where b.editie_id = p_editie_id
      and r.soort in ('ticket', 'optie', 'kamer')
      and (
        b.status = 'betaald'
        or b.status = 'wacht_op_betaling'
        or (b.status = 'gereserveerd' and b.gereserveerd_tot > now())
      )
  )
  select 'pool'::text, pool_id, coalesce(sum(aantal) filter (where status = 'betaald'), 0), coalesce(sum(aantal) filter (where status <> 'betaald'), 0)
    from actief where pool_id is not null group by pool_id
  union all
  select 'ticketsoort'::text, ticketsoort_id, coalesce(sum(aantal) filter (where status = 'betaald'), 0), coalesce(sum(aantal) filter (where status <> 'betaald'), 0)
    from actief where ticketsoort_id is not null group by ticketsoort_id
  union all
  select 'optie'::text, optie_id, coalesce(sum(aantal) filter (where status = 'betaald'), 0), coalesce(sum(aantal) filter (where status <> 'betaald'), 0)
    from actief where optie_id is not null group by optie_id;
$$;
grant execute on function public.editie_verkoopstand(uuid) to anon, authenticated, service_role;

-- 8. Publieke views ----------------------------------------------------------------------

create or replace view public.evenementen_publiek as
  select e.id, e.slug, e.titel, e.soort, e.thema, e.korte_tekst, e.verhaal, e.afbeelding_url, e.afbeeldingen,
         e.inbegrepen, e.niet_inbegrepen, e.faq, e.begeleider, e.sort_order, e.updated_at,
         o.naam as organisator_naam, o.slug as organisator_slug, o.logo_url as organisator_logo_url, o.kleur as organisator_kleur
  from public.evenementen e
  join public.organisatoren o on o.id = e.organisator_id
  where e.status = 'gepubliceerd' and o.actief;
grant select on public.evenementen_publiek to anon, authenticated, service_role;

create or replace view public.edities_publiek as
  select d.id, d.evenement_id, d.naam, d.begin_datum, d.eind_datum, d.verkoop_open, d.verkoop_sluit, d.status,
         d.min_deelnemers, d.besluitdatum, d.programma_zichtbaar_vanaf,
         case when d.programma_zichtbaar_vanaf is null or d.programma_zichtbaar_vanaf <= current_date then d.schema else '[]'::jsonb end as schema,
         d.vraag_boot, d.updated_at
  from public.edities d
  join public.evenementen e on e.id = d.evenement_id
  where d.status <> 'concept' and e.status = 'gepubliceerd';
grant select on public.edities_publiek to anon, authenticated, service_role;

create or replace view public.ticketsoorten_publiek as
  select t.id, t.editie_id, t.naam, t.omschrijving, t.prijs, t.btw_tarief, t.pool_id, t.maximum, t.verkoop_open, t.verkoop_sluit,
         t.min_per_bestelling, t.max_per_bestelling, t.bevat_logies, t.nachten, t.sort_order
  from public.ticketsoorten t
  join public.edities_publiek d on d.id = t.editie_id
  where t.actief and t.zichtbaarheid = 'openbaar';
grant select on public.ticketsoorten_publiek to anon, authenticated, service_role;

create or replace view public.capaciteitspools_publiek as
  select p.id, p.editie_id, p.naam, p.maximum, p.buffer
  from public.capaciteitspools p
  join public.edities_publiek d on d.id = p.editie_id;
grant select on public.capaciteitspools_publiek to anon, authenticated, service_role;

create or replace view public.opties_publiek as
  select o.id, o.editie_id, o.naam, o.omschrijving, o.prijs, o.btw_tarief, o.per, o.pool_id, o.dag, o.tijd, o.sort_order
  from public.opties o
  join public.edities_publiek d on d.id = o.editie_id
  where o.actief and not o.alleen_met_code;
grant select on public.opties_publiek to anon, authenticated, service_role;

-- 9. Project per editie --------------------------------------------------------------------

create or replace function public.maak_editie_project(p_editie_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_editie record;
  v_evenement record;
  v_org record;
  v_dates jsonb;
  v_id uuid;
begin
  if not (public.is_admin(auth.uid()) or auth.role() = 'service_role') then
    raise exception 'Alleen beheerders maken een project voor een editie' using errcode = '42501';
  end if;
  select * into v_editie from public.edities where id = p_editie_id for update;
  if not found then raise exception 'Editie niet gevonden'; end if;
  if v_editie.project_id is not null then return v_editie.project_id; end if;
  select * into v_evenement from public.evenementen where id = v_editie.evenement_id;
  select * into v_org from public.organisatoren where id = v_evenement.organisator_id;

  select coalesce(jsonb_agg(to_char(d, 'YYYY-MM-DD') order by d), '[]'::jsonb) into v_dates
  from generate_series(v_editie.begin_datum, v_editie.eind_datum, interval '1 day') as d;

  insert into public.program_requests (
    customer_token, customer_name, customer_email, customer_phone, customer_company,
    number_of_people, selected_dates, status, origin, quote_status,
    general_notes, excluded_fees, expires_at
  ) values (
    encode(extensions.gen_random_bytes(12), 'hex'),
    coalesce(v_org.afzender_naam, v_org.naam), coalesce(v_org.antwoord_email, 'hallo@bureauvlieland.nl'), coalesce(v_org.telefoon, ''), v_org.naam,
    0, v_dates, 'active', 'evenement', 'definitief_bevestigd',
    'Editie ' || coalesce(v_editie.naam, '') || ' van ' || v_evenement.titel || ' (evenementenmodule). Het aantal personen volgt de betaalde bestellingen.',
    array['coordination_fee', 'central_surcharge', 'tourist_tax', 'nature_contribution'],
    (v_editie.eind_datum + interval '90 days')
  ) returning id into v_id;

  update public.edities set project_id = v_id where id = p_editie_id;
  return v_id;
end;
$$;
revoke all on function public.maak_editie_project(uuid) from public, anon;
grant execute on function public.maak_editie_project(uuid) to authenticated, service_role;

-- Het aantal personen van het project volgt de betaalde bestellingen.
create or replace function public.sync_editie_headcount()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project uuid;
  v_editie uuid := coalesce(new.editie_id, old.editie_id);
begin
  select project_id into v_project from public.edities where id = v_editie;
  if v_project is not null then
    update public.program_requests
      set number_of_people = (select coalesce(sum(aantal_personen), 0) from public.bestellingen where editie_id = v_editie and status = 'betaald')
      where id = v_project;
  end if;
  return null;
end;
$$;
drop trigger if exists trg_bestellingen_headcount on public.bestellingen;
create trigger trg_bestellingen_headcount after insert or update of status, aantal_personen or delete on public.bestellingen
  for each row execute function public.sync_editie_headcount();

-- 10. Factuur bij een bestelling (service role, zonder admin) --------------------------------

create or replace function public.registreer_bestelfactuur(p_bestelling_id uuid)
returns table (id uuid, invoice_number text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_b record;
  v_project uuid;
  v_number text;
  v_id uuid;
  v_excl numeric := 0;
  v_vat numeric := 0;
begin
  if not (public.is_admin(auth.uid()) or auth.role() = 'service_role') then
    raise exception 'Niet toegestaan' using errcode = '42501';
  end if;
  select * into v_b from public.bestellingen where public.bestellingen.id = p_bestelling_id for update;
  if not found then raise exception 'Bestelling niet gevonden'; end if;
  if v_b.factuur_id is not null then
    return query select b.id, b.invoice_number from public.bureau_invoices b where b.id = v_b.factuur_id;
    return;
  end if;
  select project_id into v_project from public.edities where public.edities.id = v_b.editie_id;
  if v_project is null then
    v_project := public.maak_editie_project(v_b.editie_id);
  end if;

  select coalesce(sum(round(r.bedrag / (1 + r.btw_tarief / 100), 2)), 0),
         coalesce(sum(r.bedrag - round(r.bedrag / (1 + r.btw_tarief / 100), 2)), 0)
    into v_excl, v_vat
  from public.bestelregels r where r.bestelling_id = p_bestelling_id;

  v_number := public.next_sales_invoice_number(current_date);

  insert into public.bureau_invoices (request_id, bestelling_id, invoice_number, invoice_date, amount_excl_vat, vat_amount, invoice_type, description)
  values (v_project, p_bestelling_id, v_number, current_date, v_excl, v_vat, 'final', 'Bestelling ' || v_b.nummer)
  returning public.bureau_invoices.id into v_id;

  insert into public.bureau_invoice_lines (
    invoice_id, sort_order, kind, section, description, quantity, unit_price_excl_vat, unit_suffix, vat_rate,
    amount_excl_vat, vat_amount, amount_incl_vat
  )
  select v_id, r.sort_order, 'item', '', r.omschrijving, r.aantal,
         round(r.prijs_per_stuk / (1 + r.btw_tarief / 100), 2), '', r.btw_tarief,
         round(r.bedrag / (1 + r.btw_tarief / 100), 2),
         r.bedrag - round(r.bedrag / (1 + r.btw_tarief / 100), 2),
         r.bedrag
  from public.bestelregels r where r.bestelling_id = p_bestelling_id order by r.sort_order;

  update public.bestellingen set factuur_id = v_id where public.bestellingen.id = p_bestelling_id;
  return query select v_id, v_number;
end;
$$;
revoke all on function public.registreer_bestelfactuur(uuid) from public, anon;
grant execute on function public.registreer_bestelfactuur(uuid) to authenticated, service_role;

-- 11. Uurlijkse controle: herinneren en laten vervallen -------------------------------------------

select cron.unschedule('bestellingen-controle-hourly')
where exists (select 1 from cron.job where jobname = 'bestellingen-controle-hourly');
select cron.schedule(
  'bestellingen-controle-hourly',
  '20 * * * *',
  $cron$
  insert into public.cron_dispatch_log (jobname, request_id)
  select 'bestellingen-controle-hourly', net.http_post(
    timeout_milliseconds := 120000,
    url := 'https://utshmnyrjzwtrpttxdlw.supabase.co/functions/v1/bestellingen-controle',
    headers := '{"Content-Type":"application/json","apikey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0c2htbnlyanp3dHJwdHR4ZGx3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg3OTEwMTksImV4cCI6MjEwNDM2NzAxOX0.FR8Ia5dJaNtoL5yGBhiidmW1VKR1gvl-B29C7JnpZ9I","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0c2htbnlyanp3dHJwdHR4ZGx3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg3OTEwMTksImV4cCI6MjEwNDM2NzAxOX0.FR8Ia5dJaNtoL5yGBhiidmW1VKR1gvl-B29C7JnpZ9I"}'::jsonb,
    body := '{"triggeredBy":"cron"}'::jsonb
  );
  $cron$
);
