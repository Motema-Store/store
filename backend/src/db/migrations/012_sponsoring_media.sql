alter table sponsoring add column if not exists media_url text;
alter table sponsoring add column if not exists media_type text check (media_type in ('IMAGE', 'VIDEO'));
alter table sponsoring add column if not exists media_largeur int;
alter table sponsoring add column if not exists media_hauteur int;
