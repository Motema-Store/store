-- Recherche tolérante aux fautes.
create extension if not exists pg_trgm;

create index if not exists application_nom_trgm
  on application using gin (nom gin_trgm_ops);
create index if not exists application_resume_trgm
  on application using gin (resume gin_trgm_ops);
create index if not exists editeur_nom_trgm
  on editeur using gin (nom_public gin_trgm_ops);
