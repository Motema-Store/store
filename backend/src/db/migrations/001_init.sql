-- M0 — socle : comptes, appareils, sessions, catalogue publiable.
create extension if not exists pgcrypto;

create table if not exists utilisateur (
  id uuid primary key default gen_random_uuid(),
  telephone text not null unique,
  nom text,
  statut text not null default 'ACTIF' check (statut in ('ACTIF', 'SUSPENDU')),
  cree_le timestamptz not null default now()
);

create table if not exists appareil (
  id uuid primary key default gen_random_uuid(),
  utilisateur_id uuid not null references utilisateur(id) on delete cascade,
  modele text not null,
  niveau_api integer not null,
  abi text not null,
  densite text,
  langue text,
  empreinte text,
  cree_le timestamptz not null default now()
);
create index if not exists appareil_utilisateur_idx on appareil(utilisateur_id);

create table if not exists otp_challenge (
  id uuid primary key default gen_random_uuid(),
  telephone text not null,
  code_hash text not null,
  essais integer not null default 0,
  utilise boolean not null default false,
  cree_le timestamptz not null default now(),
  expire_le timestamptz not null
);
create index if not exists otp_telephone_idx on otp_challenge(telephone, cree_le desc);

create table if not exists session (
  id uuid primary key default gen_random_uuid(),
  utilisateur_id uuid not null references utilisateur(id) on delete cascade,
  refresh_hash text not null unique,
  cree_le timestamptz not null default now(),
  expire_le timestamptz not null,
  revoque_le timestamptz
);
create index if not exists session_utilisateur_idx on session(utilisateur_id);

create table if not exists secteur (
  id uuid primary key default gen_random_uuid(),
  libelle text not null unique,
  actif boolean not null default true,
  ordre integer not null default 0
);

create table if not exists categorie (
  id uuid primary key default gen_random_uuid(),
  libelle text not null,
  rubrique text not null check (rubrique in ('APPLICATION', 'JEU')),
  parent_id uuid references categorie(id),
  ordre integer not null default 0
);

create table if not exists editeur (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('INDIVIDUEL', 'ENTREPRISE')),
  nom_public text not null,
  statut_verification text not null default 'NON_VERIFIE'
    check (statut_verification in ('NON_VERIFIE', 'EN_ATTENTE', 'VERIFIE', 'REFUSE', 'SUSPENDU')),
  pays text,
  ville text,
  description text,
  site_internet text,
  logo_url text,
  cree_le timestamptz not null default now()
);

create table if not exists application (
  id uuid primary key default gen_random_uuid(),
  editeur_id uuid not null references editeur(id),
  package_name text not null unique,
  nom text not null,
  slug text not null unique,
  rubrique text not null check (rubrique in ('APPLICATION', 'JEU')),
  categorie_id uuid not null references categorie(id),
  resume text,
  description_longue text,
  icone_url text,
  statut text not null default 'BROUILLON'
    check (statut in ('BROUILLON', 'PUBLIEE', 'SUSPENDUE')),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index if not exists application_rubrique_idx on application(rubrique, statut);

create table if not exists version (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references application(id) on delete cascade,
  version_name text not null,
  version_code integer not null,
  min_sdk integer not null,
  cible_sdk integer,
  taille_octets bigint,
  empreinte_certificat text,
  notes text,
  statut text not null default 'BROUILLON'
    check (statut in ('BROUILLON', 'EN_VALIDATION', 'PUBLIEE', 'RETIREE')),
  publiee_le timestamptz,
  cree_le timestamptz not null default now(),
  unique (application_id, version_code)
);

create table if not exists artefact (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references version(id) on delete cascade,
  type text not null check (type in ('APK', 'AAB', 'OBB')),
  sha256 text not null,
  taille_octets bigint not null,
  url_objet text,
  cree_le timestamptz not null default now()
);

create table if not exists telechargement (
  id uuid primary key default gen_random_uuid(),
  utilisateur_id uuid references utilisateur(id),
  appareil_id uuid references appareil(id),
  version_id uuid not null references version(id),
  octets bigint,
  horodatage timestamptz not null default now()
);
create index if not exists telechargement_version_idx on telechargement(version_id, horodatage desc);
