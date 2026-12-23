-- Sponsoring : demandes éditeurs, validation et occupation des emplacements.
create table if not exists sponsoring (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references application(id) on delete cascade,
  editeur_id uuid not null references editeur(id) on delete cascade,
  type text not null check (type in ('CARROUSEL', 'CATEGORIE')),
  rang int check (rang between 1 and 10),
  categorie_id uuid references categorie(id) on delete set null,
  duree_jours int not null check (duree_jours between 1 and 365),
  statut text not null default 'DEMANDE'
    check (statut in ('DEMANDE', 'APPROUVE', 'ACTIF', 'TERMINE', 'REFUSE', 'ANNULE')),
  debut_le timestamptz,
  fin_le timestamptz,
  prix_centimes int not null default 0,
  gratuit boolean not null default true,
  motif text,
  cree_le timestamptz not null default now(),
  decide_le timestamptz
);
create index if not exists idx_sponsoring_slot on sponsoring(type, rang, categorie_id, statut, debut_le, fin_le);
create index if not exists idx_sponsoring_editeur on sponsoring(editeur_id, cree_le desc);
