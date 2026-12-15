begin;
alter table public.prado_catalogo add column if not exists revisao integer not null default 1;
grant update(dados,revisao) on public.prado_catalogo to service_role;
notify pgrst, 'reload schema';
commit;
