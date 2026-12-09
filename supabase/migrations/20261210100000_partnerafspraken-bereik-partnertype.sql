-- Partnerafspraken: bereik per partnertype en sleutels met liggend streepje
-- (docs/plan-partnerafspraken-commissie.md, fase 1).
--
-- 1. `applies_to` kent naast 'all' en 'wedding_referral_partners' ook
--    'accommodation_partners' (partner_type accommodation of both) en
--    'activity_partners' (activity_provider of both).
-- 2. `partner_agreement_applies()` beslist erop; de RLS-policy voor partners
--    en de akkoordtrigger leunen op die functie en veranderen niet.
-- 3. De twee commissieconcepten krijgen de sleutel met liggend streepje (de
--    sheet staat die nu toe) en het bereik van hun partnertype.

alter table public.partner_agreements
  drop constraint if exists partner_agreements_applies_to_check;

alter table public.partner_agreements
  add constraint partner_agreements_applies_to_check
  check (applies_to in ('all', 'wedding_referral_partners', 'accommodation_partners', 'activity_partners'));

create or replace function public.partner_agreement_applies(_agreement_id uuid, _partner_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.partner_agreements a
      join public.partners p on p.id = _partner_id
     where a.id = _agreement_id
       and (
         a.applies_to = 'all'
         or (a.applies_to = 'wedding_referral_partners' and p.receives_wedding_referrals)
         or (a.applies_to = 'accommodation_partners' and coalesce(p.partner_type, 'activity_provider') in ('accommodation', 'both'))
         or (a.applies_to = 'activity_partners' and coalesce(p.partner_type, 'activity_provider') in ('activity_provider', 'both'))
       )
  );
$$;

-- 3. De commissieconcepten: sleutel met streepje, bereik per partnertype.
-- Alleen zolang ze concept zijn; een gepubliceerde versie wijzigen we niet.

update public.partner_agreements
   set key = 'commissie-activiteiten', applies_to = 'activity_partners'
 where key = 'commissie_activiteiten' and status = 'draft';

update public.partner_agreements
   set key = 'commissie-logies', applies_to = 'accommodation_partners'
 where key = 'commissie_logies' and status = 'draft';
