-- Atelier de validation et champs de fiche manquants.
alter table application add column if not exists hashtags jsonb not null default '[]'::jsonb;
alter table application add column if not exists public_cible text;
alter table application add column if not exists video_url text;
alter table application add column if not exists politique_confidentialite text;

alter table controle add column if not exists rapport_chemin text;
