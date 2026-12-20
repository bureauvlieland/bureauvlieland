-- Commissieafspraken per partner, besluit Erwin 20 december 2026.
--
-- - Badhotel Bruin: geen commissie over eten en drinken (f&b 0). Kamer blijft
--   leeg en volgt de standaard (15 procent vanaf 2027); extra's stonden al op 0.
-- - WestCord (Strandhotel Seeduyn en Hotel De Wadden): 10 procent op logies en
--   8 procent op f&b, afwijkend van de nieuwe standaard.
-- - De Bazuin Watertaxi geeft geen commissie: alle vier de velden op 0, zodat
--   geen enkel soort onderdeel terugvalt op de standaard.
-- - Partners die nog op de oude kolomstandaard van 15 stonden zonder een echte
--   afspraak (Old Salt Gin, Staatsbosbeheer, TSM Horeca, Vliemare) krijgen een
--   leeg veld en volgen de standaardpercentages. Zuiver Traiteur blijft op 15:
--   daar is al ruim tien keer tegen dat percentage gefactureerd, dus dat is een
--   echte afspraak; de rest wordt besproken in het partnergesprek.
--
-- De triggers op partners weigeren wijzigingen aan commissievelden buiten de
-- admin-UI om; daarom tijdelijk uit, zoals in 20261211100000.
SET LOCAL session_replication_role = replica;

UPDATE public.partners
   SET fb_commission_percentage = 0, updated_at = now()
 WHERE id = 'badhotel-bruin';

UPDATE public.partners
   SET accommodation_commission_percentage = 10,
       fb_commission_percentage = 8,
       updated_at = now()
 WHERE id IN ('hotel-seeduyn', 'hotel-de-wadden');

UPDATE public.partners
   SET commission_percentage = 0,
       accommodation_commission_percentage = 0,
       fb_commission_percentage = 0,
       extras_commission_percentage = 0,
       updated_at = now()
 WHERE id = 'de-bazuin-watertaxi';

UPDATE public.partners
   SET commission_percentage = NULL, updated_at = now()
 WHERE id IN ('old-salt-gin', 'staatsbosbeheer', 'tsm-horeca-bv', 'vliemare')
   AND commission_percentage = 15;

SET LOCAL session_replication_role = origin;
