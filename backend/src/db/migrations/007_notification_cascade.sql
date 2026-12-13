-- Une notification ne survit pas à la disparition de son application.
alter table notification drop constraint if exists notification_application_id_fkey;
alter table notification add constraint notification_application_id_fkey
  foreign key (application_id) references application(id) on delete cascade;
