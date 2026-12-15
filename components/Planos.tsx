import Emissao from "./Emissao";
import { useEffect, useState } from "react";
import type { cotar } from "@/lib/cotacoes/motor";
import type { Entrada } from "@/lib/cotacoes/tipos";
import type { Dados } from "./Negociacao";

type Resultado = ReturnType<typeof cotar>;
type Ajustes = {
  plano?: string;
  cupom_pct?: number;
  adicionais: Record<string, string[]>;
  valores: Record<string, string>;
};
export type Simulacao = { ajustes: Ajustes; resultado: Resultado };
const real = (n: number) =>
  (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function centavos(s: string) {
  const [inteiro, fracao = ""] = s.replaceAll(".", "").split(",");
  return Number(inteiro + fracao.padEnd(2, "0"));
}
const mensagens: Record<string, string> = {
  sem_catalogo: "Confira a importação do catálogo no Supabase.",
  acesso_restrito: "Sessão encerrada. Entre novamente.",
  entrada_invalida: "Revise os dados do veículo e os valores informados.",
  base_inexistente: "Selecione uma base válida.",
  uf_sem_regional: "Estado sem regional cadastrada.",
  uf_obrigatoria: "Escolha o estado de circulação.",
  sem_tabela_vigente: "Não há tabela vigente nessa data para a regional.",
  regional_fora_da_base: "A base não atende ao estado selecionado.",
  plano_indisponivel: "Plano indisponível. Revise o veículo.",
  sem_plano_na_faixa: "Nenhum plano configurado para esta faixa.",
  adicionais_conflitantes:
    "Esses adicionais não podem ser combinados. Desmarque um deles.",
  nao_coberto: "Sem plano disponível para esse veículo.",
  sem_faixa: "A tabela não possui faixa de preço para esse veículo.",
};
export default function Planos({
  dados: d,
  voltar,
  guardar,
}: {
  dados: Dados;
  voltar: (s?: Simulacao) => void;
  guardar: (s: Simulacao) => void;
}) {
  const [a, set] = useState<Ajustes>(
    d.simulacao?.ajustes ?? { adicionais: {}, valores: {} },
  );
  const [r, resultado] = useState<Resultado | null>(null);
  const [erro, aviso] = useState("");
  const [ocupado, aguardar] = useState(true);

  const [confirmada, definir] = useState<Entrada | null>(null);
  function mudar(p: Partial<Ajustes>) {
    aguardar(true);
    aviso("");
    set({ ...a, ...p });
  }
  useEffect(() => {
    const controller = new AbortController();
    async function calcular() {
      try {
        const adesoes: Record<string, number> = {};
        for (const [id, s] of Object.entries(a.valores)) {
          if (!s) continue;
          if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(s)) {
            aviso("Informe a adesão em reais, por exemplo 149,90.");
            return;
          }
          adesoes[id] = centavos(s);
        }
        const entrada: Entrada = {
          tipo:
            d.tipo === "Carro"
              ? "carro"
              : d.tipo === "Moto"
                ? "moto"
                : "caminhao",
          marca: d.marca,
          modelo: d.modelo,
          ano_modelo: Number(d.ano),
          valor_fipe_centavos: centavos(d.fipe),
          data: d.data,
          base: d.base,
          uf: d.uf,
          adesoes,
          plano: a.plano,
          cupom_pct: a.cupom_pct,
          adicionais: a.adicionais,
        };
        const res = await fetch("/api/cotacao", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entrada),
          signal: controller.signal,
        });
        const valor: Resultado = await res.json();
        if (controller.signal.aborted) return;
        if (valor.status === "erro")
          aviso(mensagens[valor.codigo] ?? "Revise a simulação.");
        else {
          resultado(valor);
          definir(entrada);
        }
      } catch {
        if (!controller.signal.aborted)
          aviso("Não foi possível calcular. Confira sua conexão.");
      } finally {
        if (!controller.signal.aborted) aguardar(false);
      }
    }
    const t = setTimeout(calcular, 220);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [a, d]);
  return (
    <section className="space-y-5 text-sm">
      <div className="panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="min-w-0 break-words">
          <h2 className="text-lg font-semibold">
            {d.marca} {d.modelo}
          </h2>
          <p className="mt-1 text-muted">
            {d.ano} · {d.uf} · FIPE {real(centavos(d.fipe))}
          </p>
        </div>
        {r?.status === "ok" && (
          <label>
            Cupom
            <select
              className="field"
              value={a.cupom_pct ?? 0}
              onChange={(e) =>
                mudar({ cupom_pct: Number(e.target.value) || undefined })
              }
            >
              <option value="0">Sem desconto</option>
              {[5, 10, 15].map((n) => (
                <option key={n} value={n}>
                  {n}%
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p role="status" className="text-muted">
        {ocupado
          ? "Calculando…"
          : erro
            ? "Valores pendentes de atualização"
            : r?.status === "ok"
              ? a.plano
                ? "Plano selecionado. Confira os valores antes de guardar."
                : "Escolha um plano para guardar a simulação."
              : ""}
      </p>
      {erro && (
        <div role="alert" className="text-danger">
          {erro}{" "}
          <button
            className="underline"
            onClick={() => {
              mudar({});
            }}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {r?.status === "fora_da_tabela" && (
        <div className="panel p-6">
          <h2 className="mb-2 text-lg font-semibold">Fora da tabela</h2>
          {r.teto_centavos != null
            ? "O valor FIPE supera o teto de " + real(r.teto_centavos) + "."
            : r.cobre_desde != null
              ? "Cobertura a partir do ano " + r.cobre_desde + "."
              : mensagens[r.motivo]}
        </div>
      )}
      {r?.status === "ok" && (
        <>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            {r.planos.map((p) => {
              const id = p.plano;
              const ids = a.adicionais[id] ?? [];
              return (
                <article
                  key={id}
                  className={
                    "panel min-w-0 space-y-5 p-5 " +
                    (a.plano === id ? "ring-2 ring-primary" : "")
                  }
                >
                  <label className="flex cursor-pointer items-center gap-3 text-xl font-bold text-navy">
                    <input
                      type="radio"
                      name="plano"
                      className="size-5 accent-primary"
                      checked={a.plano === id}
                      onChange={() => mudar({ plano: id })}
                    />
                    {p.nome}
                  </label>
                  <p className="text-muted">{p.descricao}</p>
                  <div>
                    <span className="text-3xl font-bold text-primary">
                      {erro || ocupado
                        ? "—"
                        : real(p.mensalidade_final_centavos)}
                    </span>{" "}
                    / mês
                    <p className="mt-2 text-xs text-muted">
                      Tabela {real(p.mensalidade_original_centavos)} · Extras{" "}
                      {real(p.adicionais_centavos)} · Desconto {p.cupom_pct}%
                    </p>
                  </div>
                  <details className="border-y border-line py-4">
                    <summary className="cursor-pointer font-semibold text-primary">
                      {p.qtd_servicos} serviços incluídos
                    </summary>
                    <ul className="mt-3 list-disc space-y-2 pl-4 text-muted">
                      {p.servicos.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </details>
                  {p.adicionais.length > 0 && (
                    <fieldset>
                      <legend className="mb-2 font-semibold">
                        Adicionais mensais
                      </legend>
                      {p.adicionais.map((x) => (
                        <label
                          key={x.adicional}
                          className="flex cursor-pointer items-center gap-2 py-2"
                        >
                          <input
                            type="checkbox"
                            className="size-4 shrink-0 accent-primary"
                            checked={ids.includes(x.adicional)}
                            onChange={(e) =>
                              mudar({
                                adicionais: {
                                  ...a.adicionais,
                                  [id]: e.target.checked
                                    ? [...ids, x.adicional]
                                    : ids.filter((i) => i !== x.adicional),
                                },
                              })
                            }
                          />
                          <span>{x.nome}</span>
                          <span className="ml-auto whitespace-nowrap font-medium">
                            {real(x.preco_centavos)}
                          </span>
                        </label>
                      ))}
                    </fieldset>
                  )}
                  <label className="block font-medium">
                    Adesão combinada (R$)
                    <input
                      className="field"
                      placeholder={(p.adesao_original_centavos / 100)
                        .toFixed(2)
                        .replace(".", ",")}
                      inputMode="decimal"
                      value={a.valores[id] ?? ""}
                      onChange={(e) =>
                        mudar({
                          valores: { ...a.valores, [id]: e.target.value },
                        })
                      }
                    />
                  </label>
                  <p className="text-muted">
                    Pagamento único de{" "}
                    {erro || ocupado ? "—" : real(p.adesao_final_centavos)}
                  </p>
                </article>
              );
            })}
          </div>
          <p className="rounded-xl bg-teal-50 p-4 leading-6 text-teal-900">
            Participação em evento{" "}
            <strong>{real(r.participacao.valor_centavos)}</strong>{" "}
            {r.participacao.bps != null
              ? "(" + r.participacao.bps / 100 + "% da FIPE)"
              : "(fixa)"}{" "}
            ·{" "}
            {r.cobra_rastreador
              ? "Exige rastreador"
              : "Sem exigência de rastreador"}{" "}
            · Validade até {r.valida_ate.split("-").reverse().join("/")}
          </p>
        </>
      )}
      <div className="flex flex-wrap justify-between gap-3">
        <button
          className="secondary"
          onClick={() =>
            voltar(
              r && !erro && !ocupado ? { ajustes: a, resultado: r } : undefined,
            )
          }
        >
          Revisar dados
        </button>
        <button
          disabled={!r || ocupado || !!erro || (r.status === "ok" && !a.plano)}
          className="action disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => r && guardar({ ajustes: a, resultado: r })}
        >
          Guardar rascunho
        </button>
      </div>
      {confirmada &&
        r &&
        !ocupado &&
        !erro &&
        (r.status === "fora_da_tabela" || a.plano) && (
          <Emissao dados={d} entrada={confirmada} previa={r} />
        )}
      <p className="text-xs text-muted">
        Os rascunhos são temporários. As cotações emitidas ficam gravadas.
      </p>
    </section>
  );
}
