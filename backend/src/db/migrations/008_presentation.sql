-- Présentation enrichie : bannière, mise en avant payante, captures normalisées.
-- Ajout seul : aucune colonne retirée, aucune donnée réécrite.

alter table application add column if not exists banniere_url text;
alter table application add column if not exists promotion_rang integer;
alter table application add column if not exists promotion_jusqu timestamptz;

create index if not exists application_promotion_idx
  on application (promotion_rang)
  where promotion_rang is not null;

alter table capture add column if not exists format text not null default 'PHONE';
alter table capture add column if not exists largeur integer;
alter table capture add column if not exists hauteur integer;

alter table capture drop constraint if exists capture_format_check;
alter table capture add constraint capture_format_check
  check (format in ('PHONE', 'TABLET', 'BANNIERE'));
