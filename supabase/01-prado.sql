begin;
create table public.prado_perfis(
 id uuid primary key references auth.users(id),
 nome text not null check (length(trim(nome))>0),
 whatsapp text not null check(whatsapp ~ '^55[0-9]{10,11}$'),
 papel text not null check(papel in ('admin','vendedor'))
);
create table public.prado_catalogo(
 id int primary key check(id=1),
 dados jsonb not null
);
create table public.prado_negociacoes(
 id uuid primary key,
 vendedor uuid not null references public.prado_perfis(id),
 etapa text not null default 'cotacao' check(etapa in ('novo','cotacao','negociacao','venda','perdida')),
 criada_em timestamptz not null default now()
);
create table public.prado_cotacoes(
 numero bigint generated always as identity primary key,
 pedido uuid not null,
 vendedor uuid not null references public.prado_perfis(id),
 negociacao uuid not null default gen_random_uuid() references public.prado_negociacoes(id) deferrable initially deferred,
 token uuid unique,
 criada_em timestamptz not null default now(),
 retrato jsonb not null,
 unique(vendedor,pedido),
 check((retrato#>>'{resultado,status}'='ok' and token is not null) or
 (retrato#>>'{resultado,status}'='fora_da_tabela' and token is null))
);
create function public.prado_apos_emissao() returns trigger language plpgsql set search_path='' as $$
begin
 insert into public.prado_negociacoes(id,vendedor) values(new.negociacao,new.vendedor)
 on conflict(id) do nothing;
 return new;
end; $$;
create trigger criar_negociacao after insert on public.prado_cotacoes for each row execute function public.prado_apos_emissao();
create function public.prado_imutavel() returns trigger language plpgsql set search_path='' as $$
begin
 raise exception 'A cotação emitida é imutável';
end; $$;
create trigger preservar before update or delete on public.prado_cotacoes for each row execute function public.prado_imutavel();
alter table public.prado_perfis enable row level security;
alter table public.prado_catalogo enable row level security;
alter table public.prado_negociacoes enable row level security;
alter table public.prado_cotacoes enable row level security;
revoke all on public.prado_perfis, public.prado_catalogo, public.prado_negociacoes, public.prado_cotacoes from public, anon, authenticated;
revoke all on function public.prado_imutavel(), public.prado_apos_emissao() from public, anon, authenticated;
grant select on public.prado_perfis to service_role;
grant select,insert on public.prado_catalogo,public.prado_cotacoes,public.prado_negociacoes to service_role;
grant usage on sequence public.prado_cotacoes_numero_seq to service_role;
commit;
