-- Prérequis techniques et aperçus par format d'écran.
alter table application add column if not exists ram_min_mo integer;
alter table application add column if not exists type_ecran text not null default 'TOUS';
alter table application add column if not exists video_url_tablette text;

alter table application drop constraint if exists application_type_ecran_check;
alter table application add constraint application_type_ecran_check
  check (type_ecran in ('TOUS', 'TELEPHONE', 'TABLETTE'));

update application set ram_min_mo = 2048 where ram_min_mo is null;
