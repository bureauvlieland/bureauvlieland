-- Evenementen en tickets, fase 2: logies en allotments
-- (docs/plan-thematische-reizen.md, "Fase 2: logies en allotments").
--
-- Een allotmentverzoek is één vraag van het bureau aan één logiespartner,
-- voor één of meer edities (een reeks). Elk allotment is één kamertype van
-- die partner voor één editie: aantal kamers, prijs per persoon per nacht
-- op een tweepersoonskamer (besluit 6), toeslag voor alleen, verzorging,
-- aankomst en vertrek, releasedatum. De partner zegt toe, past aan of
-- weigert in het portaal. Verkochte kamers staan als bestelregels met soort
-- 'kamer' en verkoper 'partner' (besluit 11: prijs en verkoper per regel).
-- De kamerprijs is de gewone commerciële prijs; commissie achteraf zoals nu
-- via het project (besluit 7).

-- 1. Allotmentverzoeken --------------------------------------------------------------------

create table if not exists public.allotmentverzoeken (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.evenementen(id) on delete cascade,
  partner_id text not null references public.partners(id) on delete cascade,
  titel text not null,
  bericht text,
  releasedatum date,
  status text not null default 'open' check (status in ('open', 'beantwoord', 'gesloten')),
  -- [{ van: 'bureau' | 'partner', tekst, at }]
  berichten jsonb not null default '[]'::jsonb,
  verzonden_at timestamptz,
  herinnerd_op timestamptz,
  beantwoord_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.allotmentverzoeken is 'Eén uitvraag van het bureau aan één logiespartner voor kamers bij een of meer edities.';
create index if not exists allotmentverzoeken_partner_idx on public.allotmentverzoeken (partner_id, status);
create index if not exists allotmentverzoeken_evenement_idx on public.allotmentverzoeken (evenement_id);
grant select, insert, update, delete on public.allotmentverzoeken to authenticated;
grant all on public.allotmentverzoeken to service_role;
alter table public.allotmentverzoeken enable row level security;
create policy "Admins beheren allotmentverzoeken" on public.allotmentverzoeken for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Partners lezen eigen allotmentverzoeken" on public.allotmentverzoeken for select to authenticated
  using (partner_id = public.get_partner_id(auth.uid()));
create trigger trg_allotmentverzoeken_updated_at before update on public.allotmentverzoeken
  for each row execute function public.update_updated_at_column();

-- 2. Allotments ----------------------------------------------------------------------------

create table if not exists public.allotments (
  id uuid primary key default gen_random_uuid(),
  verzoek_id uuid references public.allotmentverzoeken(id) on delete set null,
  editie_id uuid not null references public.edities(id) on delete cascade,
  partner_id text not null references public.partners(id) on delete cascade,
  room_type_id uuid references public.partner_room_types(id) on delete set null,
  -- Naam van het kamertype op het moment van uitvragen; blijft staan als de partner het kamertype wijzigt.
  kamertype text not null,
  max_bezetting integer not null default 2 check (max_bezetting between 1 and 6),
  aantal_gevraagd integer not null default 0 check (aantal_gevraagd >= 0),
  -- Toegezegd aantal kamers; bij de uitvraag gelijk aan het gevraagde aantal.
  aantal integer not null default 0 check (aantal >= 0),
  -- Commerciële kamerprijs per kamer per nacht (ter informatie en als basis voor de commissie).
  prijs_per_nacht numeric,
  -- Wat de gast betaalt: per persoon per nacht op een tweepersoonskamer, inclusief btw (besluit 6).
  bijdrage_pp numeric not null default 0 check (bijdrage_pp >= 0),
  -- Toeslag per nacht voor wie alleen op een kamer slaapt; "kamer delen" kost geen toeslag.
  toeslag_eenpersoons numeric not null default 0 check (toeslag_eenpersoons >= 0),
  -- Extra nacht per persoon per nacht; leeg betekent gelijk aan de bijdrage.
  verlenging_prijs_per_nacht numeric,
  max_extra_nachten integer not null default 0 check (max_extra_nachten between 0 and 7),
  btw_tarief numeric not null default 9,
  verzorging text not null default 'logies_ontbijt' check (verzorging in ('logies', 'logies_ontbijt', 'halfpension')),
  aankomst date not null,
  vertrek date not null,
  releasedatum date,
  status text not null default 'uitgevraagd'
    check (status in ('uitgevraagd', 'toegezegd', 'aangepast', 'geweigerd', 'vrijgegeven', 'afgerekend')),
  bericht_partner text,
  beantwoord_at timestamptz,
  vrijgegeven_at timestamptz,
  kamerlijst_verzonden_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (vertrek > aankomst)
);
comment on table public.allotments is 'Kamers van één kamertype van één logiespartner voor één editie, verkocht via de kassa.';
create index if not exists allotments_editie_idx on public.allotments (editie_id, status);
create index if not exists allotments_partner_idx on public.allotments (partner_id, status);
create index if not exists allotments_verzoek_idx on public.allotments (verzoek_id) where verzoek_id is not null;
grant select, insert, update, delete on public.allotments to authenticated;
grant all on public.allotments to service_role;
alter table public.allotments enable row level security;
create policy "Admins beheren allotments" on public.allotments for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Partners lezen eigen allotments" on public.allotments for select to authenticated
  using (partner_id = public.get_partner_id(auth.uid()));
create trigger trg_allotments_updated_at before update on public.allotments
  for each row execute function public.update_updated_at_column();

-- 3. Kamerregels op de bestelling -----------------------------------------------------------

alter table public.bestelregels
  add column if not exists allotment_id uuid references public.allotments(id) on delete set null,
  -- twee: twee personen op een tweepersoonskamer; een: alleen met toeslag; delen: alleen, kamer delen met een andere gast.
  add column if not exists bezetting text check (bezetting is null or bezetting in ('twee', 'een', 'delen')),
  -- Aantal kamers dat deze regel uit het allotment neemt (delen telt als een halve kamer, naar boven afgerond).
  add column if not exists kamers integer not null default 0,
  add column if not exists aankomst date,
  add column if not exists vertrek date;
create index if not exists bestelregels_allotment_idx on public.bestelregels (allotment_id) where allotment_id is not null;

-- 4. Annuleringsstaffel per organisator (besluit 10) en besluitdatum als automatische stap --

alter table public.organisatoren
  add column if not exists annuleringsstaffel jsonb not null default
    '[{"tot_dagen": 42, "percentage": 30}, {"tot_dagen": 14, "percentage": 60}, {"tot_dagen": 0, "percentage": 100}]'::jsonb;
comment on column public.organisatoren.annuleringsstaffel is 'Kosten bij annuleren van verblijf: tot zoveel dagen voor aankomst zoveel procent. Tickets zijn niet restitueerbaar.';

alter table public.edities
  add column if not exists besluit_gemeld_at timestamptz;
comment on column public.edities.besluit_gemeld_at is 'Wanneer het bureau gemaild is dat het minimum op de besluitdatum niet gehaald is.';

-- 5. Verkoopstand: ook kamers per allotment -------------------------------------------------

create or replace function public.editie_verkoopstand(p_editie_id uuid)
returns table (soort text, ref_id uuid, verkocht bigint, gereserveerd bigint)
language sql
stable
security definer
set search_path = public
as $$
  with actief as (
    select r.pool_id, r.ticketsoort_id, r.optie_id, r.allotment_id, r.aantal, r.kamers, b.status, b.gereserveerd_tot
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
    from actief where optie_id is not null group by optie_id
  union all
  select 'allotment'::text, allotment_id, coalesce(sum(kamers) filter (where status = 'betaald'), 0), coalesce(sum(kamers) filter (where status <> 'betaald'), 0)
    from actief where allotment_id is not null group by allotment_id;
$$;
grant execute on function public.editie_verkoopstand(uuid) to anon, authenticated, service_role;

-- 6. Publieke view voor de kassa ------------------------------------------------------------

create or replace view public.allotments_publiek as
  select a.id, a.editie_id, a.partner_id, p.name as partner_naam, p.address_city as partner_plaats, p.location_description as partner_ligging,
         p.image_url as partner_afbeelding_url,
         a.kamertype, rt.description as kamertype_omschrijving, rt.images as kamertype_afbeeldingen, rt.facilities as kamertype_faciliteiten,
         a.max_bezetting, a.aantal, a.bijdrage_pp, a.toeslag_eenpersoons, a.verlenging_prijs_per_nacht, a.max_extra_nachten, a.btw_tarief,
         a.verzorging, a.aankomst, a.vertrek, a.releasedatum
  from public.allotments a
  join public.partners p on p.id = a.partner_id
  left join public.partner_room_types rt on rt.id = a.room_type_id
  join public.edities_publiek d on d.id = a.editie_id
  where a.status in ('toegezegd', 'aangepast')
    and a.aantal > 0
    and (a.releasedatum is null or a.releasedatum >= current_date);
grant select on public.allotments_publiek to anon, authenticated, service_role;

-- 7. Kamerlijst per allotment (bureau en de eigen partner) ---------------------------------

create or replace function public.allotment_kamerlijst(p_allotment_id uuid)
returns table (
  bestelling_id uuid, nummer text, status text, koper_naam text, koper_email text, koper_telefoon text,
  personen integer, bezetting text, kamers integer, aankomst date, vertrek date, nachten integer,
  omschrijving text, dieet text, opmerkingen text, namen text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not (
    coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
    or public.is_admin(auth.uid())
    or exists (select 1 from public.allotments a where a.id = p_allotment_id and a.partner_id = public.get_partner_id(auth.uid()))
  ) then
    raise exception 'Geen toegang tot deze kamerlijst';
  end if;
  return query
    select b.id, b.nummer, b.status, b.koper_naam, b.koper_email, b.koper_telefoon,
           r.aantal, r.bezetting, r.kamers, r.aankomst, r.vertrek, r.nachten,
           r.omschrijving, b.dieet, b.opmerkingen,
           (select string_agg(t.naam, ', ' order by t.created_at) from public.tickets t where t.bestelling_id = b.id and t.naam is not null and t.naam <> '')
    from public.bestelregels r
    join public.bestellingen b on b.id = r.bestelling_id
    where r.allotment_id = p_allotment_id
      and r.soort = 'kamer'
      and b.status in ('betaald', 'wacht_op_betaling', 'gereserveerd')
      and (b.status <> 'gereserveerd' or b.gereserveerd_tot > now())
    order by b.status = 'betaald' desc, b.created_at;
end;
$$;
grant execute on function public.allotment_kamerlijst(uuid) to authenticated, service_role;
