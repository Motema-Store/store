-- M1 — usages : favoris, préférences, notifications, téléchargements.
alter table utilisateur add column if not exists preferences jsonb not null default '{}'::jsonb;
alter table upload add column if not exists content_type text;

create table if not exists favori (
  utilisateur_id uuid not null references utilisateur(id) on delete cascade,
  application_id uuid not null references application(id) on delete cascade,
  ajoute_le timestamptz not null default now(),
  primary key (utilisateur_id, application_id)
);

create table if not exists notification (
  id uuid primary key default gen_random_uuid(),
  utilisateur_id uuid not null references utilisateur(id) on delete cascade,
  type text not null check (type in ('NOUVEAUTE','MISE_A_JOUR','SIGNALEMENT','SYSTEME')),
  titre text not null,
  corps text,
  application_id uuid references application(id),
  lu boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists notification_utilisateur_idx on notification(utilisateur_id, cree_le desc);
