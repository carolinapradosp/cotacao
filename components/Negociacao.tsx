import { useState } from "react";
import {
  UserRound,
  CarFront,
  ClipboardCheck,
  ArrowRight,
  ArrowLeft,
  Save,
  Info,
  Check,
} from "lucide-react";
const vazio = {
  id: "",
  nome: "",
  celular: "",
  email: "",
  placa: "",
  tipo: "Carro",
  marca: "",
  modelo: "",
  ano: "",
  uf: "",
  fipe: "",
};
export type Dados = typeof vazio;
const campos = {
  nome: "Nome completo",
  celular: "Celular",
  email: "E-mail",
  placa: "Placa",
  tipo: "Tipo de veículo",
  marca: "Marca",
  modelo: "Modelo",
  ano: "Ano do modelo",
  uf: "Estado de circulação",
  fipe: "Valor FIPE (R$)",
};
const etapas = ["Cliente", "Veículo", "Revisão"];
const icones = [UserRound, CarFront, ClipboardCheck];
const estados =
  "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(
    " ",
  );
export default function Negociacao({
  inicial,
  guardar,
}: {
  inicial: Dados | null;
  guardar: (d: Dados) => void;
}) {
  const [d, set] = useState(inicial ?? vazio);
  const [passo, ir] = useState(0);
  const Icon = icones[passo];
  function mudar(n: number) {
    ir(n);
    window.scrollTo(0, 0);
  }
  function campo(
    k: keyof typeof campos,
    placeholder: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) {
    return (
      <label className={k === "nome" ? "sm:col-span-2" : ""}>
        {campos[k]}
        <input
          required
          className="field"
          name={k}
          placeholder={placeholder}
          value={d[k]}
          pattern=".*\S.*"
          {...props}
          onChange={(e) => set({ ...d, [k]: e.target.value })}
        />
      </label>
    );
  }
  function lista(k: "tipo" | "uf", valores: string[]) {
    return (
      <label>
        {campos[k]}
        <select
          required
          className="field"
          value={d[k]}
          onChange={(e) => set({ ...d, [k]: e.target.value })}
        >
          <option value="" disabled>
            Selecione
          </option>
          {valores.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <>
      <p className="text-sm text-muted">
        Preencha os dados do cliente e do veículo para preparar a cotação.
      </p>
      <ol className="my-7 flex items-center gap-2 sm:gap-4">
        {etapas.map((e, i) => (
          <li
            key={e}
            aria-current={passo === i ? "step" : undefined}
            className={
              "flex items-center gap-1.5 text-xs font-semibold sm:gap-3 sm:text-sm " +
              (i !== 2 ? "flex-1 " : "") +
              (i === passo ? "text-primary" : "text-muted")
            }
          >
            <span
              className={
                "grid size-6 shrink-0 place-items-center rounded-full sm:size-8 " +
                (i === passo
                  ? "bg-primary text-white"
                  : i < passo
                    ? "bg-success text-white"
                    : "border border-slate-300 bg-white")
              }
            >
              {i < passo ? <Check size={15} /> : i + 1}
            </span>
            {e}
            {i !== 2 && <span className="h-px flex-1 bg-slate-300" />}
          </li>
        ))}
      </ol>
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_285px]">
        <form
          className="panel min-w-0"
          onSubmit={(e) => {
            e.preventDefault();
            if (passo < 2) mudar(passo + 1);
            else guardar({ ...d, id: d.id || crypto.randomUUID() });
          }}
        >
          <div className="flex items-center gap-3 border-b border-line px-5 py-5 sm:px-7">
            <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-primary">
              <Icon size={21} />
            </span>
            <h2 aria-live="polite" className="text-lg font-semibold text-navy">
              {
                ["Dados do cliente", "Dados do veículo", "Confira os dados"][
                  passo
                ]
              }
            </h2>
          </div>
          <div
            key={passo}
            className="grid gap-5 p-5 text-sm font-medium sm:grid-cols-2 sm:p-7"
          >
            {passo === 0 && (
              <>
                {campo("nome", "Nome e sobrenome", { autoComplete: "name" })}
                {campo("celular", "(11) 99999-9999", {
                  type: "tel",
                  autoComplete: "tel",
                  pattern: String.raw`(?:\+55\s?)?(?:\(\d{2}\)|\d{2})\s?9\d{4}\-?\d{4}`,
                  title: "Use o DDD e os 9 dígitos do celular",
                })}
                {campo("email", "nome@exemplo.com", {
                  type: "email",
                  autoComplete: "email",
                })}
              </>
            )}
            {passo === 1 && (
              <>
                {campo("placa", "ABC1D23", {
                  pattern: "[A-Za-z]{3}-?[0-9][A-Za-z0-9][0-9]{2}",
                  maxLength: 8,
                })}
                {lista("tipo", ["Carro", "Moto", "Caminhão"])}
                {campo("marca", "Ex. Hyundai")}
                {campo("modelo", "Versão completa da FIPE")}
                {campo("ano", "2018", {
                  inputMode: "numeric",
                  pattern: "[12][0-9]{3}",
                })}
                {lista("uf", estados)}
                {campo("fipe", "77.829,00", {
                  inputMode: "decimal",
                  pattern: String.raw`(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?`,
                  title: "Valor em reais, por exemplo 77.829,00",
                })}
              </>
            )}
            {passo === 2 &&
              Object.entries(campos).map(([k, t]) => (
                <div key={k} className="min-w-0">
                  <p className="mb-1 text-xs text-muted">{t}</p>
                  <p className="break-words">{d[k as keyof Dados]}</p>
                </div>
              ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-5 sm:px-7">
            {passo > 0 ? (
              <button
                type="button"
                className="secondary"
                onClick={() => mudar(passo - 1)}
              >
                <ArrowLeft size={16} />
                Voltar
              </button>
            ) : (
              <span className="text-xs text-muted">Etapa 1 de 3</span>
            )}
            <button type="submit" className="action">
              {passo === 2 ? (
                <>
                  <Save size={17} />
                  Guardar rascunho
                </>
              ) : (
                <>
                  Continuar
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </div>
        </form>
        <aside className="rounded-2xl border border-teal-100 bg-[#e9f7f5] p-5 text-sm leading-6 text-[#224e51]">
          <h2 className="mb-2 flex items-center gap-2 font-semibold">
            <Info size={18} />
            {
              ["Antes de começar", "Valor do veículo", "Rascunho temporário"][
                passo
              ]
            }
          </h2>
          <p>
            {
              [
                "Tenha em mãos a placa, a versão do veículo e o valor FIPE.",
                "Informe o valor da versão e do ano do modelo. O estado de circulação pode ser diferente do estado da placa.",
                "Confira o celular e a versão do veículo antes de guardar.",
              ][passo]
            }
          </p>
          <p className="mt-4 border-t border-teal-700/15 pt-4 text-xs leading-5">
            Use dados de teste. Recarregar ou fechar esta aba apaga os dados.
          </p>
        </aside>
      </div>
    </>
  );
}
