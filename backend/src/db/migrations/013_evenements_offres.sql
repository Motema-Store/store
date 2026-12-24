-- Événements et offres éditoriaux, et réglage des sections de l'accueil.

create table if not exists evenement (
  id uuid primary key default gen_random_uuid(),
  titre text not null,
  description text,
  application_id uuid references application(id) on delete set null,
  media_url text,
  debut_le timestamptz not null default now(),
  fin_le timestamptz not null,
  actif boolean not null default true,
  cree_le timestamptz not null default now()
);
create index if not exists evenement_fenetre_idx on evenement (actif, debut_le, fin_le);

create table if not exists offre (
  id uuid primary key default gen_random_uuid(),
  titre text not null,
  description text,
  application_id uuid references application(id) on delete set null,
  reduction text,
  media_url text,
  debut_le timestamptz not null default now(),
  fin_le timestamptz not null,
  actif boolean not null default true,
  cree_le timestamptz not null default now()
);
create index if not exists offre_fenetre_idx on offre (actif, debut_le, fin_le);

create table if not exists section_accueil (
  titre text primary key,
  ordre integer not null default 100,
  visible boolean not null default true
);

insert into section_accueil (titre, ordre) values
  ('Recommandé pour vous', 10),
  ('Productivité', 20),
  ('Tendances du moment', 30),
  ('Applications populaires', 40),
  ('Meilleurs classements', 50),
  ('Événements en cours', 60),
  ('Offres pour vous', 70),
  ('Catégories d''applications', 80),
  ('Jeux', 90),
  ('Sélection du moment', 95),
  ('Nouveautés', 100)
on conflict (titre) do nothing;
