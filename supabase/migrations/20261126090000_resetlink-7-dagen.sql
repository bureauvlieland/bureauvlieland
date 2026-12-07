-- Wachtwoord-resetlink (zelfservice en admin-reset) is 7 dagen geldig in
-- plaats van 1 uur. De echte termijn is de Supabase-instelling mailer_otp_exp
-- (604800 s, zie supabase/config.toml [auth.email] en docs/deployen.md); dit
-- past alleen de tekst in de mailtemplate aan. De fallback-teksten in de edge
-- functions zijn gelijk aangepast.
update public.email_templates
set body_html = replace(body_html, 'Deze link is persoonlijk en 1 uur geldig.', 'Deze link is persoonlijk en 7 dagen geldig.'),
    updated_at = now()
where id = 'partner_password_reset'
  and body_html like '%Deze link is persoonlijk en 1 uur geldig.%';
