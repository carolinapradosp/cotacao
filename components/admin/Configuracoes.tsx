"use client";
import { useEffect, useState } from "react";
import { Save, RotateCcw } from "lucide-react";
import type { Config } from "@/lib/configuracoes";
import { abas, type Aba, Editor, preparar } from "./Editor";

type Versao = { config: Config; revisao: number };
const opcoes = Object.keys(abas) as Aba[];
export default function Configuracoes({
  alterar,
}: {
  alterar: (sujo: boolean) => void;
}) {
  const [dados, receber] = useState<Versao | null>(null);
  const [aba, abrir] = useState<Aba>("regionais");
  const [selecao, selecionar] = useState("");
  const [erro, avisar] = useState("");
  const [ok, mensagem] = useState("");
  const [ocupado, bloquear] = useState(true);
  const [sujo, marcar] = useState(false);
  const [sub, escolher] = useState("");
  const [ciclo, reler] = useState(0);
  function pendente(v: boolean) {
    marcar(v);
    alterar(v);
  }
  useEffect(() => {
    const ctrl = new AbortController();
    async function carregar() {
      try {
        const res = await fetch("/api/configuracoes", {
          signal: ctrl.signal,
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok) throw Error(json.erro);
        receber(json);
      } catch (e) {
        if (!ctrl.signal.aborted)
          avisar(e instanceof Error ? e.message : "Verifique sua conexão.");
      } finally {
        if (!ctrl.signal.aborted) bloquear(false);
      }
    }
    carregar();
    return () => ctrl.abort();
  }, [ciclo]);
  function trocar(proxima: Aba, valor = "", detalhe = "") {
    if (sujo && !confirm("Descartar alterações ainda não salvas?"))
      return false;
    escolher(detalhe);
    abrir(proxima);
    selecionar(valor);
    pendente(false);
    avisar("");
    mensagem("");
    return true;
  }
  const c = dados?.config;
  const id = selecao || c?.[aba][0]?.id || "";
  async function salvar(form: HTMLFormElement) {
    if (!dados || !c || ocupado) return;
    avisar("");
    mensagem("");
    try {
      const edicao = preparar({ c, aba, id }, new FormData(form));
      if (edicao.tipo === "regionais") {
        const antigas = c.regionais.find((x) => x.id === id)!.ufs;
        const movidas = edicao.estados.filter((x) => !antigas.includes(x));
        if (
          movidas.length &&
          !confirm(
            "Transferir " +
              movidas.join(", ") +
              " para " +
              edicao.nome +
              "? Isso pode mudar os preços nas próximas cotações.",
          )
        )
          return;
      }
      bloquear(true);
      const res = await fetch("/api/configuracoes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ edicao, revisao: dados.revisao }),
      });
      const json = await res.json();
      if (!res.ok) throw Error(json.erro);
      if (id === "novo") selecionar(json.config[aba].at(-1).id);
      receber(json);
      pendente(false);
      mensagem("Alterações salvas. As cotações emitidas foram preservadas.");
    } catch (e) {
      avisar(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      bloquear(false);
    }
  }
  return (
    <div className="space-y-5 text-sm">
      <p className="text-muted">
        As alterações valem para novas simulações. Salve cada composição ou
        faixa antes de trocar a seleção.
      </p>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((k) => (
          <button
            key={k}
            disabled={ocupado}
            aria-pressed={k === aba}
            className={k === aba ? "action" : "secondary"}
            onClick={() => {
              if (k !== aba) trocar(k);
            }}
          >
            {abas[k]}
          </button>
        ))}
      </div>
      <div className="panel p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-navy">
            {abas[aba]}{" "}
            {c && (
              <span className="text-sm font-normal text-muted">
                ({c[aba].length})
              </span>
            )}
          </h2>
          <button
            className="secondary"
            disabled={ocupado}
            onClick={() => {
              if (trocar(aba)) {
                bloquear(true);
                reler((n) => n + 1);
              }
            }}
          >
            <RotateCcw size={15} />
            Recarregar
          </button>
        </div>
        {!dados && <p role="status">{erro || "Carregando catálogo…"}</p>}
        {dados && c && (
          <>
            <label className="mb-5 block font-medium">
              Registro
              <select
                disabled={ocupado}
                className="field"
                value={id}
                onChange={(e) => trocar(aba, e.target.value)}
              >
                {c[aba].map((x) => (
                  <option value={x.id} key={x.id}>
                    {x.nome}
                  </option>
                ))}
                {(aba === "servicos" || aba === "adicionais") && (
                  <option value="novo">
                    + Cadastrar {aba === "servicos" ? "serviço" : "adicional"}
                  </option>
                )}
              </select>
            </label>
            <form
              key={JSON.stringify([aba, id, dados.revisao, ciclo, sub])}
              onChange={(e) => {
                if (
                  e.target instanceof HTMLSelectElement &&
                  ["regional", "selecao"].includes(e.target.name)
                )
                  return;
                pendente(true);
                mensagem("");
                avisar("");
              }}
              onSubmit={(e) => {
                e.preventDefault();
                void salvar(e.currentTarget);
              }}
            >
              <fieldset disabled={ocupado} className="min-w-0 space-y-5">
                <Editor
                  c={c}
                  id={id}
                  aba={aba}
                  sub={sub}
                  escolher={(v) => trocar(aba, id, v)}
                />
              </fieldset>
              <div className="sticky bottom-0 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white py-4">
                {erro ? (
                  <p role="alert" className="text-danger">
                    {erro}
                  </p>
                ) : (
                  <p
                    className={ok ? "text-success" : "text-muted"}
                    role="status"
                  >
                    {ok ||
                      (sujo
                        ? "Alterações pendentes"
                        : "Revisão " + dados.revisao)}
                  </p>
                )}
                <button
                  disabled={ocupado}
                  className="action disabled:opacity-60"
                >
                  <Save size={16} />
                  {ocupado ? "Aguarde…" : "Salvar alterações"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
