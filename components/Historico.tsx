import { useEffect, useState } from "react";
type Item = {
  numero: number;
  token: string | null;
  criada_em: string;
  nome: string;
  placa: string;
  modelo: string;
  motivo?: string;
};
const motivos: Record<string, string> = {
  nao_coberto: "Veículo sem cobertura",
  ano_nao_coberto: "Ano sem cobertura",
  sem_faixa: "Sem faixa de preço",
  acima_do_teto: "Acima do teto",
};
export default function Historico() {
  const [lista, set] = useState<Item[] | null>(null);
  const [erro, falhou] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/historico", { signal: ctrl.signal })
      .then(async (res) => {
        if (!res.ok) throw Error();
        set(await res.json());
      })
      .catch(() => {
        if (!ctrl.signal.aborted) falhou(true);
      });
    return () => ctrl.abort();
  }, []);
  if (erro)
    return (
      <p role="alert">
        Não foi possível abrir o histórico. Confira sua sessão.
      </p>
    );
  if (!lista) return <p role="status">Carregando cotações…</p>;
  return (
    <div className="space-y-3 text-sm">
      <p className="mb-6 text-muted">
        {lista.length
          ? "Suas últimas 50 emissões, da mais recente para a mais antiga."
          : "Você ainda não emitiu cotações."}
      </p>
      {lista.map((d) => (
        <article
          key={d.numero}
          className="panel flex flex-wrap items-center justify-between gap-3 p-5"
        >
          <div className="min-w-0 break-words">
            <p className="text-muted">
              Nº {String(d.numero).padStart(6, "0")} ·{" "}
              {new Date(d.criada_em).toLocaleDateString("pt-BR", {
                timeZone: "America/Sao_Paulo",
              })}
            </p>
            <h2 className="my-1 text-base font-semibold">{d.nome}</h2>
            <p>
              {d.placa} · {d.modelo}
            </p>
          </div>
          {d.token ? (
            <a
              href={"/proposta/" + d.token}
              target="_blank"
              rel="noreferrer"
              className="secondary"
            >
              Abrir proposta
            </a>
          ) : (
            <p>{motivos[d.motivo ?? ""] ?? "Fora da tabela"}</p>
          )}
        </article>
      ))}
    </div>
  );
}
