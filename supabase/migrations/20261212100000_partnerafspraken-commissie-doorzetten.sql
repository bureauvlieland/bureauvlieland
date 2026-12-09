-- Partnerafspraken: percentage doorzetten bij akkoord
-- (docs/plan-partnerafspraken-commissie.md, fase 4).
--
-- Een afspraak kan percentages dragen (commission_terms). Geeft een partner
-- akkoord, dan komen die percentages met het tijdstip van akkoord in het
-- profiel te staan (agreed_commission_*). Het profiel blijft leidend: de
-- rekenvelden commission_percentage, accommodation_commission_percentage en
-- extras_commission_percentage veranderen niet. Wijkt een gevuld profielveld
-- af van het geaccepteerde percentage, dan maakt de trigger een werkbanktaak
-- zodat het bureau bewust kiest. Een leeg profielveld volgt de standaard
-- (fase 5) en levert geen taak op.

-- 1. Kolommen ------------------------------------------------------------------

alter table public.partner_agreements
  add column if not exists commission_terms jsonb
  check (commission_terms is null or jsonb_typeof(commission_terms) = 'object');

comment on column public.partner_agreements.commission_terms is
  'Percentages uit de afspraak, bv. {"activity":20,"lodging":15,"fb":8}. Leeg = geen doorwerking naar het profiel.';

alter table public.partners
  add column if not exists agreed_commission_terms jsonb,
  add column if not exists agreed_commission_at timestamptz,
  add column if not exists agreed_commission_agreement_id uuid
    references public.partner_agreements(id) on delete set null;

comment on column public.partners.agreed_commission_terms is
  'Percentages uit de laatst geaccepteerde commissieafspraak. Alleen ter informatie: de rekenmodules lezen de gewone profielvelden.';

-- Alleen de akkoordtrigger (en een beheerder) mag deze velden zetten.
create or replace function public.partners_protect_agreed_commission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.agreed_commission_terms is distinct from old.agreed_commission_terms
     or new.agreed_commission_at is distinct from old.agreed_commission_at
     or new.agreed_commission_agreement_id is distinct from old.agreed_commission_agreement_id
  then
    if coalesce(current_setting('app.agreed_commission_sync', true), '') = '1' then
      return new;
    end if;
    if auth.uid() is not null
       and coalesce(auth.role(), '') <> 'service_role'
       and not public.is_admin(auth.uid())
    then
      raise exception 'De geaccepteerde commissieafspraak kan alleen via een akkoord veranderen'
        using errcode = 'insufficient_privilege';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.partners_protect_agreed_commission() from public;

drop trigger if exists trg_partners_protect_agreed_commission on public.partners;
create trigger trg_partners_protect_agreed_commission
  before update on public.partners
  for each row execute function public.partners_protect_agreed_commission();

-- 2. Akkoord zet de percentages door ----------------------------------------------

create or replace function public.partner_agreement_acceptance_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.partners%rowtype;
  v_title text;
  v_terms jsonb;
  v_afwijkingen text := '';
  v_regel text;
begin
  select * into p from public.partners where id = new.partner_id;
  select title, commission_terms into v_title, v_terms from public.partner_agreements where id = new.agreement_id;

  insert into public.admin_todos (title, description, priority, status, related_partner_id, auto_type, auto_entity_id)
  values (
    left(format('%s akkoord met "%s" (versie %s)', coalesce(p.name, new.partner_id), coalesce(v_title, 'afspraak'), new.version), 200),
    format('Akkoord gegeven op %s door %s. Zie Systeem → Partnerafspraken.', to_char(new.accepted_at at time zone 'Europe/Amsterdam', 'DD-MM-YYYY HH24:MI'), coalesce(nullif(new.accepted_by_email, ''), 'de partner')),
    'low',
    'todo',
    new.partner_id,
    'partner_agreement_accepted',
    new.id::text
  );

  if v_terms is null or v_terms = '{}'::jsonb then
    return new;
  end if;

  -- Percentages met tijdstip van akkoord in het profiel; de rekenvelden blijven staan.
  perform set_config('app.agreed_commission_sync', '1', true);
  update public.partners
     set agreed_commission_terms = v_terms,
         agreed_commission_at = new.accepted_at,
         agreed_commission_agreement_id = new.agreement_id
   where id = new.partner_id;
  perform set_config('app.agreed_commission_sync', '', true);

  -- Afwijkingen: alleen een gevuld profielveld dat anders is dan de afspraak.
  if v_terms ? 'activity' and p.commission_percentage is not null
     and p.commission_percentage <> (v_terms ->> 'activity')::numeric then
    v_afwijkingen := v_afwijkingen || format('activiteiten: afspraak %s%%, profiel %s%%. ', v_terms ->> 'activity', p.commission_percentage);
  end if;
  if v_terms ? 'lodging' and p.accommodation_commission_percentage is not null
     and p.accommodation_commission_percentage <> (v_terms ->> 'lodging')::numeric then
    v_afwijkingen := v_afwijkingen || format('logies: afspraak %s%%, profiel %s%%. ', v_terms ->> 'lodging', p.accommodation_commission_percentage);
  end if;
  if v_terms ? 'fb' and p.extras_commission_percentage is not null
     and p.extras_commission_percentage <> (v_terms ->> 'fb')::numeric then
    v_afwijkingen := v_afwijkingen || format('f&b: afspraak %s%%, profiel %s%%. ', v_terms ->> 'fb', p.extras_commission_percentage);
  end if;

  if v_afwijkingen <> '' then
    v_regel := 'Het profiel gaat voor bij het rekenen. Kies bewust: zet het profielveld leeg (dan geldt de standaard van de afspraak) of laat het staan als er een aparte afspraak is. ';
    insert into public.admin_todos (title, description, priority, status, related_partner_id, auto_type, auto_entity_id)
    select
      left(format('Profiel wijkt af van commissieafspraak: %s', coalesce(p.name, new.partner_id)), 200),
      left(v_afwijkingen || v_regel, 1000),
      'normal', 'todo', new.partner_id,
      'commission_agreement_mismatch', new.partner_id
    where not exists (
      select 1 from public.admin_todos t
      where t.auto_type = 'commission_agreement_mismatch'
        and t.auto_entity_id = new.partner_id
        and t.status <> 'done'
    );
  end if;

  return new;
end;
$$;

revoke all on function public.partner_agreement_acceptance_after_insert() from public;

-- 3. De twee concepten dragen hun percentages ------------------------------------

update public.partner_agreements
   set commission_terms = '{"activity": 20}'::jsonb
 where key = 'commissie-activiteiten' and status = 'draft' and commission_terms is null;

update public.partner_agreements
   set commission_terms = '{"lodging": 15, "fb": 8}'::jsonb
 where key = 'commissie-logies' and status = 'draft' and commission_terms is null;
