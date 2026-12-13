-- Suppression d'une application : les objets qui en dépendent suivent.
-- Sans cela, une simple remise à zéro du jeu de démonstration échoue.

alter table soumission drop constraint if exists soumission_application_id_fkey;
alter table soumission add constraint soumission_application_id_fkey
  foreign key (application_id) references application(id) on delete cascade;

alter table soumission drop constraint if exists soumission_version_id_fkey;
alter table soumission add constraint soumission_version_id_fkey
  foreign key (version_id) references version(id) on delete cascade;

alter table telechargement drop constraint if exists telechargement_version_id_fkey;
alter table telechargement add constraint telechargement_version_id_fkey
  foreign key (version_id) references version(id) on delete cascade;

alter table signalement drop constraint if exists signalement_application_id_fkey;
alter table signalement add constraint signalement_application_id_fkey
  foreign key (application_id) references application(id) on delete cascade;
