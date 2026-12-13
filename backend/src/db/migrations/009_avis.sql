-- Avis et commentaires imbriqués. Une note racine porte les cœurs ;
-- les réponses héritent du fil, sans note.
create table if not exists avis (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references application(id) on delete cascade,
  utilisateur_id uuid not null references utilisateur(id) on delete cascade,
  parent_id uuid references avis(id) on delete cascade,
  note smallint,
  texte text,
  cree_le timestamptz not null default now(),
  masque boolean not null default false,
  constraint avis_note_check check (note is null or (note between 1 and 5)),
  constraint avis_texte_check check (texte is null or char_length(texte) between 1 and 2000),
  constraint avis_racine_note check (parent_id is not null or note is not null)
);

create unique index if not exists avis_racine_unique
  on avis (application_id, utilisateur_id)
  where parent_id is null;

create index if not exists avis_application_idx
  on avis (application_id, cree_le desc);

create index if not exists avis_parent_idx
  on avis (parent_id);
