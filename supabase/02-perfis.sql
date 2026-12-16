-- Crie as duas contas no Authentication antes de executar.
-- Troque os e-mails, os nomes e os números de exemplo.
-- O nome e o WhatsApp de quem emitir ficarão visíveis na proposta.
do $$
begin
 insert into public.prado_perfis (id,nome,whatsapp,papel)
 select u.id, p.nome,p.whatsapp,p.papel
 from auth.users u join (values
('admin@pradoseguros.com.br','Carolina Prado','5511913288205','admin'),
('vendedor@pradoseguros.com.br','Consultor Prado','5511913288205','vendedor')
 ) as p(email,nome,whatsapp,papel) on lower(u.email)=lower(p.email)
 on conflict (id) do update set nome=excluded.nome,whatsapp=excluded.whatsapp,papel=excluded.papel;
 if not found then raise exception 'Confira os e-mails do Authentication.';end if;
 if not exists(select from public.prado_perfis where papel='vendedor') or not exists(select from public.prado_perfis where papel='admin') then raise exception 'É preciso vincular as duas contas.';end if;
end $$;
select nome,papel from public.prado_perfis;
