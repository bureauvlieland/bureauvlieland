-- Partnerafspraken: akkoord verplicht voor gebruik van het portaal
-- (docs/plan-partnerafspraken-commissie.md, Akkoord verplicht).
--
-- Zolang een partner een gepubliceerde afspraak nog niet heeft geaccepteerd,
-- laat het portaal alleen de pagina Afspraken zien. Dat is frontendlogica
-- (PartnerLayout); deze migratie voegt alleen de uitzondering toe: een
-- beheerder kan het akkoord voor één partner uitstellen tot een datum, zodat
-- een partner met een lopende boeking niet vastloopt terwijl het gesprek
-- over de voorwaarden nog loopt.

alter table public.partners
  add column if not exists agreements_deferred_until date;

comment on column public.partners.agreements_deferred_until is
  'Tot en met deze datum mag de partner het portaal gebruiken zonder akkoord op openstaande afspraken. Alleen een beheerder zet dit.';

-- Alleen een beheerder (of de service role) mag het uitstel zetten; een
-- partner mag zijn eigen rij bewerken, maar niet dit veld.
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

  if new.agreements_deferred_until is distinct from old.agreements_deferred_until then
    if auth.uid() is not null
       and coalesce(auth.role(), '') <> 'service_role'
       and not public.is_admin(auth.uid())
    then
      raise exception 'Alleen een beheerder kan het akkoord op afspraken uitstellen'
        using errcode = 'insufficient_privilege';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.partners_protect_agreed_commission() from public;
