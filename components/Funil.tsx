"use client";
import { useEffect, useState } from "react";
import { ExternalLink, RefreshCw, Search, CarFront } from "lucide-react";
import { etapas, nomes, type Negocio, type Etapa } from "@/lib/funil";

const cores: Record<Etapa, string> = {
  novo: "bg-slate-500",
  cotacao: "bg-blue-500",
  negociacao: "bg-amber-500",
  venda: "bg-teal-600",
  perdida: "bg-rose-500",
};
const motivos: Record<string, string> = {
  nao_coberto: "Veículo sem cobertura",
  ano_nao_coberto: "Ano sem cobertura",
  sem_faixa: "Sem faixa de preço",
  acima_do_teto: "Acima do teto",
};
const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const data = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
});
function normalizar(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
export default function Funil({
  filtroInicial = "",
}: {
  filtroInicial?: Etapa | "";
}) {
  const [itens, setItens] = useState<Negocio[]>([]);
  const [equipe, setEquipe] = useState(false);
  const [busca, pesquisar] = useState("");
  const [filtro, filtrar] = useState<string>(filtroInicial);
  const [ciclo, atualizar] = useState(0);
  const [carregando, carregar] = useState(true);
  const [salvando, salvar] = useState("");
  const [erro, avisar] = useState("");
  const [mensagem, informar] = useState("");
  const [destino, destacar] = useState("");
  useEffect(() => {
    const ctrl = new AbortController();
    async function listar() {
      try {
        const res = await fetch("/api/funil", {
          cache: "no-store",
          signal: ctrl.signal,
        });
        const valor = await res.json();
        if (!res.ok) throw Error(valor.erro);
        setItens(valor.itens);
        setEquipe(valor.equipe);
      } catch (e) {
        if (!ctrl.signal.aborted)
          avisar(
            e instanceof Error
              ? e.message
              : "Não foi possível carregar o funil.",
          );
      } finally {
        if (!ctrl.signal.aborted) carregar(false);
      }
    }
    listar();
    return () => ctrl.abort();
  }, [ciclo]);

  async function mover(n: Negocio, etapa: Etapa) {
    destacar("");
    if (salvando || carregando || etapa === n.etapa) return;
    informar("");
    avisar("");
    if (!n.token && etapa === "venda") {
      avisar("Não é possível vender um veículo sem plano disponível.");
      return;
    }
    salvar(n.id);
    try {
      const res = await fetch("/api/funil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: n.id, anterior: n.etapa, etapa }),
      });
      const valor = await res.json();
      if (!res.ok) throw Error(valor.erro);
      setItens((lista) =>
        lista.map((item) =>
          item.id === n.id ? { ...item, etapa: valor.etapa } : item,
        ),
      );
      informar(n.cliente + " passou para " + nomes[etapa] + ".");
      if (filtro) filtrar(etapa);
    } catch (e) {
      avisar(
        e instanceof Error
          ? e.message
          : "Não foi possível confirmar a mudança. Atualize o funil.",
      );
    } finally {
      salvar("");
    }
  }
  const termo = normalizar(busca);
  const lista = itens.filter((n) =>
    [
      n.cliente,
      n.placa,
      n.marca + " " + n.modelo,
      n.responsavel,
      String(n.numero).padStart(6, "0"),
    ].some((s) => normalizar(s).includes(termo)),
  );
  const ocupado = carregando || !!salvando;
  return (
    <section className="text-sm">
      <p className="text-muted">
        {equipe ? "Negociações da equipe" : "Minhas negociações"} ·{" "}
        {itens.length} no total
      </p>
      <div className="my-5 flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 basis-full sm:flex-1">
          <Search size={18} className="absolute top-3.5 left-3 text-muted" />
          <input
            className="field mt-0 pl-10"
            type="search"
            aria-label="Pesquisar negociações"
            placeholder="Nome, placa, modelo ou nº"
            value={busca}
            onChange={(e) => pesquisar(e.target.value)}
          />
        </label>
        <select
          aria-label="Filtrar por etapa"
          className="field mt-0 w-auto flex-1 sm:flex-none"
          value={filtro}
          onChange={(e) => filtrar(e.target.value)}
        >
          <option value="">Todas as etapas</option>
          {etapas.map((et) => (
            <option key={et} value={et}>
              {nomes[et]}
            </option>
          ))}
        </select>
        <button
          className="secondary disabled:opacity-60"
          disabled={ocupado}
          onClick={() => {
            avisar("");
            informar("");
            carregar(true);
            atualizar((c) => c + 1);
          }}
        >
          <RefreshCw size={16} className={carregando ? "animate-spin" : ""} />
          Atualizar
        </button>
      </div>
      <p role="status" className="mb-4 text-muted">
        {carregando
          ? "Carregando negociações…"
          : salvando
            ? "Salvando etapa…"
            : mensagem ||
              "Use o seletor do cartão ou arraste para outra etapa."}
      </p>
      {erro && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-danger">
          {erro}
        </p>
      )}
      {!carregando && !erro && !lista.length ? (
        <div className="panel p-6">
          {busca
            ? "Nenhuma negociação encontrada."
            : "As negociações aparecerão aqui após a emissão da primeira cotação."}
        </div>
      ) : (
        <div
          className={
            filtro ? "max-w-md" : "grid gap-3 sm:grid-cols-2 xl:grid-cols-5"
          }
        >
          {etapas
            .filter((et) => !filtro || et === filtro)
            .map((et) => {
              const coluna = lista.filter((n) => n.etapa === et);
              return (
                <section
                  key={et}
                  aria-label={nomes[et]}
                  data-etapa={et}
                  className={
                    "min-w-0 rounded-2xl border p-2 xl:min-h-96 " +
                    (destino === et
                      ? "border-primary bg-blue-50"
                      : "border-line bg-slate-200/50")
                  }
                  onDragOver={(e) => {
                    if (e.dataTransfer.types.includes("application/x-prado")) {
                      e.preventDefault();
                      destacar(et);
                    }
                  }}
                  onDragLeave={(e) => {
                    if (
                      !e.currentTarget.contains(e.relatedTarget as Node | null)
                    )
                      destacar("");
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    destacar("");
                    const n = itens.find(
                      (i) =>
                        i.id === e.dataTransfer.getData("application/x-prado"),
                    );
                    if (n) void mover(n, et);
                  }}
                >
                  <h2 className="flex items-center gap-2 px-1 py-3 text-[13px] font-semibold text-navy">
                    <span
                      className={"size-2 shrink-0 rounded-full " + cores[et]}
                    />
                    {nomes[et]}
                    <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs">
                      {coluna.length}
                    </span>
                  </h2>
                  {!coluna.length && (
                    <p className="rounded-xl border border-dashed border-slate-300 py-5 text-center text-xs text-muted">
                      Sem negociações
                    </p>
                  )}
                  {coluna.map((n) => (
                    <article
                      key={n.id}
                      draggable={!ocupado && !filtro}
                      onDragStart={(e) => {
                        e.dataTransfer.setData("application/x-prado", n.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => destacar("")}
                      className="panel mb-2 space-y-3 rounded-xl p-3 [overflow-wrap:anywhere] last:mb-0"
                    >
                      <div className="flex flex-wrap justify-between gap-1 text-[11px] text-muted">
                        <span>#{String(n.numero).padStart(6, "0")}</span>
                        <time dateTime={n.criada_em}>
                          {data.format(new Date(n.criada_em))}
                        </time>
                      </div>
                      <h3 className="text-base font-bold leading-5 text-navy">
                        {n.cliente}
                      </h3>
                      <div className="text-xs leading-5 text-muted">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <CarFront size={15} />
                          {n.placa.toUpperCase()}
                        </p>
                        {n.marca} {n.modelo}
                      </div>
                      {n.mensalidade !== null ? (
                        <p className="text-xs font-medium">
                          {n.plano}
                          <br />
                          <strong className="text-base text-primary">
                            {moeda.format(n.mensalidade / 100)}
                          </strong>{" "}
                          / mês
                        </p>
                      ) : (
                        <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
                          {motivos[n.motivo ?? ""] ?? "Fora da tabela"}
                        </p>
                      )}
                      {equipe && (
                        <p className="text-xs text-muted">
                          Por {n.responsavel}
                        </p>
                      )}
                      <label className="block text-xs text-muted">
                        Etapa
                        <select
                          className="field mt-1 h-11 px-1 text-sm text-navy"
                          aria-label={"Etapa de " + n.cliente}
                          value={n.etapa}
                          disabled={ocupado}
                          onChange={(e) =>
                            void mover(n, e.target.value as Etapa)
                          }
                        >
                          {etapas.map((v) => (
                            <option
                              key={v}
                              disabled={v === "venda" && !n.token}
                              value={v}
                            >
                              {nomes[v]}
                            </option>
                          ))}
                        </select>
                      </label>
                      {n.token && (
                        <a
                          draggable={false}
                          className="flex items-center gap-1.5 py-1 text-xs font-semibold text-primary hover:underline"
                          target="_blank"
                          rel="noreferrer"
                          href={"/proposta/" + n.token}
                        >
                          Abrir proposta <ExternalLink size={14} />
                        </a>
                      )}
                    </article>
                  ))}
                </section>
              );
            })}
        </div>
      )}
    </section>
  );
}
