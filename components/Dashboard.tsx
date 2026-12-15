"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  ExternalLink,
  Plus,
  RefreshCw,
  FileCheck2,
  Handshake,
  BriefcaseBusiness,
  CircleX,
} from "lucide-react";
import { nomes, etapas, type Etapa, type Negocio } from "@/lib/funil";
import { resumo } from "@/lib/dashboard";

const cores: Record<Etapa, string> = {
  novo: "bg-slate-500",
  cotacao: "bg-primary",
  negociacao: "bg-amber-500",
  venda: "bg-teal-600",
  perdida: "bg-rose-500",
};
const dataBR = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "America/Sao_Paulo",
});
const hora = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});
const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
type Props = { nova: () => void; funil: (etapa?: Etapa) => void };
type Visao = { itens: Negocio[]; equipe: boolean; instante: Date };
export default function Dashboard({ nova, funil }: Props) {
  const [dados, definir] = useState<Visao | null>(null);
  const [erro, avisar] = useState("");
  const [carregando, carregar] = useState(true);
  const [ciclo, recarregar] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    async function consultar() {
      try {
        const res = await fetch("/api/funil", {
          cache: "no-store",
          signal: ctrl.signal,
        });
        const json = await res.json();
        if (!res.ok) {
          avisar(json.erro || "Não foi possível carregar o painel.");
          return;
        }
        if (!ctrl.signal.aborted)
          definir({
            ...json,
            instante: new Date(res.headers.get("date") || Date.now()),
          });
      } catch {
        if (!ctrl.signal.aborted)
          avisar("Não foi possível consultar o funil. Confira a conexão.");
      } finally {
        if (!ctrl.signal.aborted) carregar(false);
      }
    }
    consultar();
    return () => ctrl.abort();
  }, [ciclo]);
  const itens = dados?.itens ?? [];
  const { porEtapa, abertas, propostasHoje, recentes } = resumo(
    itens,
    dados?.instante ?? new Date(0),
  );
  const cards = [
    {
      titulo: "Em aberto",
      valor: abertas,
      icone: BriefcaseBusiness,
      cor: "bg-blue-50 text-primary",
      nota: "Negociações ativas",
    },
    {
      titulo: "Propostas hoje",
      valor: propostasHoje,
      icone: FileCheck2,
      cor: "bg-violet-50 text-violet-700",
      nota: "Links gerados no dia",
    },
    {
      titulo: "Vendas",
      valor: porEtapa.venda,
      icone: Handshake,
      cor: "bg-teal-50 text-success",
      nota: "Na etapa Venda",
    },
    {
      titulo: "Perdidas",
      valor: porEtapa.perdida,
      icone: CircleX,
      cor: "bg-rose-50 text-rose-700",
      nota: "Na etapa Perdida",
    },
  ];
  return (
    <div className="space-y-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted" role="status">
          {carregando
            ? "Atualizando indicadores…"
            : !erro && dados
              ? (dados.equipe ? "Equipe comercial" : "Minhas negociações") +
                " · Atualizado às " +
                hora.format(dados.instante)
              : ""}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            className="secondary"
            title="Atualizar indicadores"
            aria-label="Atualizar indicadores"
            disabled={carregando}
            onClick={() => {
              carregar(true);
              avisar("");
              recarregar((c) => c + 1);
            }}
          >
            <RefreshCw size={17} className={carregando ? "animate-spin" : ""} />
          </button>
          <button className="action" onClick={nova}>
            <Plus size={18} />
            Nova negociação
          </button>
        </div>
      </div>
      {erro ? (
        <p role="alert" className="rounded-xl bg-red-50 p-5 text-danger">
          {erro}
        </p>
      ) : (
        dados && (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {cards.map(({ titulo, valor, icone: Icon, cor, nota }) => (
                <article key={titulo} className="panel p-3 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-medium text-muted">
                    <h2>{titulo}</h2>
                    <span className={"hidden rounded-xl p-2 sm:block " + cor}>
                      <Icon size={19} />
                    </span>
                  </div>
                  <p className="my-2 text-3xl font-bold tabular-nums text-navy">
                    {valor}
                  </p>
                  <p className="text-xs text-muted">{nota}</p>
                </article>
              ))}
            </div>
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(290px,1fr)_2fr]">
              <section className="panel p-5">
                <h2 className="text-lg font-semibold text-navy">
                  Funil de vendas
                </h2>
                <p className="mt-1 mb-4 text-xs text-muted">
                  {itens.length}{" "}
                  {itens.length === 1 ? "negociação" : "negociações"} no total
                </p>
                {etapas.map((et) => (
                  <button
                    key={et}
                    onClick={() => funil(et)}
                    className="group block w-full rounded-lg py-3 text-left"
                    aria-label={"Ver etapa " + nomes[et]}
                  >
                    <span className="mb-2 flex items-center gap-1 text-sm font-medium group-hover:text-primary">
                      {nomes[et]}
                      <strong className="ml-auto">{porEtapa[et]}</strong>
                      <ChevronRight size={15} className="text-muted" />
                    </span>
                    <span className="block h-2 rounded-full bg-slate-100">
                      <span
                        className={"block h-full rounded-full " + cores[et]}
                        style={{
                          width:
                            (itens.length
                              ? (100 * porEtapa[et]) / itens.length
                              : 0) + "%",
                        }}
                      />
                    </span>
                  </button>
                ))}
                <button
                  className="secondary mt-4 w-full"
                  onClick={() => funil()}
                >
                  Abrir funil <ArrowRight size={16} />
                </button>
              </section>
              <section className="panel min-w-0">
                <h2 className="border-b border-line p-5 text-lg font-semibold text-navy">
                  Negociações recentes
                </h2>
                {!recentes.length && (
                  <p className="p-6 text-muted">
                    Emita a primeira cotação para acompanhar a negociação aqui.
                  </p>
                )}
                {recentes.map((n) => (
                  <article
                    key={n.id}
                    className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-line px-5 py-4 last:border-0 sm:grid-cols-[minmax(0,1fr)_8.75rem_8rem]"
                  >
                    <div className="col-span-2 min-w-0 sm:col-span-1">
                      <h3 className="truncate font-semibold text-navy">
                        {n.cliente}
                      </h3>
                      <p
                        className="mt-1 truncate text-xs text-muted"
                        title={n.marca + " " + n.modelo}
                      >
                        {dataBR.format(new Date(n.criada_em))} ·{" "}
                        {n.placa.toUpperCase()} · {n.marca} {n.modelo}
                      </p>
                    </div>
                    <span className="flex items-center gap-2 text-xs font-medium">
                      <span
                        className={
                          "size-2 shrink-0 rounded-full " + cores[n.etapa]
                        }
                      />
                      {nomes[n.etapa]}
                    </span>
                    <div className="text-right text-xs">
                      {n.mensalidade !== null && (
                        <p className="font-semibold tabular-nums">
                          {moeda.format(n.mensalidade / 100)}/mês
                        </p>
                      )}
                      {n.token ? (
                        <a
                          href={"/proposta/" + n.token}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          Ver proposta <ExternalLink size={13} />
                        </a>
                      ) : (
                        <span className="text-amber-800">Fora da tabela</span>
                      )}
                    </div>
                  </article>
                ))}
              </section>
            </div>
          </>
        )
      )}
    </div>
  );
}
