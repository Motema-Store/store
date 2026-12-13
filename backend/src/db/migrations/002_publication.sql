-- M2/M3 — console éditeur, soumissions, décisions, publication, audit.

create table if not exists compte_console (
  id uuid primary key default gen_random_uuid(),
  editeur_id uuid references editeur(id),
  email text not null unique,
  nom text not null,
  role text not null check (role in ('SUPER_ADMIN','ADMIN','RESP_VALIDATION','TESTEUR','MODERATEUR','CATALOGUE','ANALYSTE','EDITEUR')),
  mot_de_passe_hash text not null,
  actif boolean not null default true,
  cree_le timestamptz not null default now()
);

create table if not exists piece_editeur (
  id uuid primary key default gen_random_uuid(),
  editeur_id uuid not null references editeur(id) on delete cascade,
  type text not null check (type in ('IDENTITE','RCCM','AUTRE')),
  url text not null,
  etat text not null default 'DEPOSEE' check (etat in ('DEPOSEE','VALIDEE','REFUSEE')),
  deposee_le timestamptz not null default now()
);

create table if not exists upload (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references version(id) on delete cascade,
  sha256 text not null,
  taille_octets bigint not null,
  chemin text not null,
  statut text not null default 'EN_ATTENTE' check (statut in ('EN_ATTENTE','RECU','CONFIRME','EXPIRE')),
  expire_le timestamptz not null,
  cree_le timestamptz not null default now()
);

create table if not exists soumission (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  application_id uuid not null references application(id),
  version_id uuid not null references version(id),
  statut text not null default 'SOUMISE'
    check (statut in ('SOUMISE','VERIFICATION','EN_ATTENTE','EN_TEST','CORRECTION','APPROUVEE','PUBLIEE','SUSPENDUE','REJETEE','ARCHIVEE')),
  points_de_test jsonb not null default '[]'::jsonb,
  testeur_id uuid references compte_console(id),
  soumise_le timestamptz not null default now(),
  affectee_le timestamptz,
  decidee_le timestamptz
);
create index if not exists soumission_statut_idx on soumission(statut, soumise_le);

create table if not exists controle (
  id uuid primary key default gen_random_uuid(),
  soumission_id uuid not null references soumission(id) on delete cascade,
  type text not null check (type in ('AUTO','SECURITE','TEST_ISOLE','FONCTIONNEL')),
  verdict text not null check (verdict in ('CONFORME','ANOMALIE','ECHEC')),
  details jsonb not null default '{}'::jsonb,
  rapport_url text,
  execute_le timestamptz not null default now(),
  duree_ms integer
);

create table if not exists decision (
  id uuid primary key default gen_random_uuid(),
  soumission_id uuid not null unique references soumission(id) on delete cascade,
  resultat text not null check (resultat in ('APPROUVER','CORRECTION','REJETER')),
  motif_code text not null,
  commentaire text not null,
  decideur_id uuid not null references compte_console(id),
  decidee_le timestamptz not null default now(),
  publication_planifiee timestamptz
);

create table if not exists message_soumission (
  id uuid primary key default gen_random_uuid(),
  soumission_id uuid not null references soumission(id) on delete cascade,
  auteur_type text not null check (auteur_type in ('EDITEUR','VALIDATEUR','SYSTEME')),
  auteur_id uuid,
  corps text not null,
  cree_le timestamptz not null default now()
);

create table if not exists capture (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references application(id) on delete cascade,
  url text not null,
  ordre integer not null default 0
);

create table if not exists permission_app (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references application(id) on delete cascade,
  nom text not null,
  libelle text,
  usage text
);

create table if not exists application_secteur (
  application_id uuid not null references application(id) on delete cascade,
  secteur_id uuid not null references secteur(id) on delete cascade,
  primary key (application_id, secteur_id)
);

create table if not exists signalement (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references application(id),
  utilisateur_id uuid not null references utilisateur(id),
  motif text not null check (motif in ('CONTENU','SECURITE','USURPATION','DYSFONCTIONNEMENT','AUTRE')),
  message text,
  statut text not null default 'OUVERT' check (statut in ('OUVERT','EN_EXAMEN','TRAITE','REJETE')),
  cree_le timestamptz not null default now(),
  traite_le timestamptz,
  traite_par uuid references compte_console(id)
);

create table if not exists selection (
  id uuid primary key default gen_random_uuid(),
  libelle text not null,
  ordre integer not null default 0,
  actif boolean not null default true
);

create table if not exists selection_application (
  selection_id uuid not null references selection(id) on delete cascade,
  application_id uuid not null references application(id) on delete cascade,
  ordre integer not null default 0,
  primary key (selection_id, application_id)
);

create table if not exists journal_audit (
  id bigserial primary key,
  acteur_id uuid,
  acteur_nom text,
  acteur_type text not null check (acteur_type in ('CONSOLE','SYSTEME')),
  action text not null,
  cible_type text,
  cible_id text,
  avant jsonb,
  apres jsonb,
  horodatage timestamptz not null default now()
);
create index if not exists audit_horodatage_idx on journal_audit(horodatage desc);
