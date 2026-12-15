begin;
-- A mudança de etapa pertence à negociação. O retrato permanece intacto.
grant update (etapa) on public.prado_negociacoes to service_role;
create index if not exists prado_cotacoes_por_negociacao
 on public.prado_cotacoes (negociacao,numero desc);
create or replace view public.prado_funil with (security_invoker=true) as
select n.id, n.etapa, n.vendedor, n.criada_em,
 c.numero,c.token,
 c.retrato#>>'{cliente,nome}' as cliente,
 c.retrato->>'placa' as placa,
 c.retrato#>>'{entrada,marca}' as marca,
 c.retrato#>>'{entrada,modelo}' as modelo,
 c.retrato#>>'{vendedor,nome}' as responsavel,
 c.retrato#>>'{resultado,motivo}' as motivo,
 p.plano->>'nome' as plano,
 (p.plano->>'mensalidade_final_centavos')::bigint as mensalidade
from public.prado_negociacoes n
join lateral (
 select numero, token, retrato from public.prado_cotacoes
 where negociacao=n.id and vendedor=n.vendedor
 order by numero desc limit 1
) c on true
left join lateral (
 select value as plano from jsonb_array_elements(c.retrato#>'{resultado,planos}')
 where value->>'selecionado'='true' limit 1
) p on true;
revoke all on public.prado_funil from public, anon, authenticated;
grant select on public.prado_funil to service_role;
notify pgrst, 'reload schema';
commit;
