import { notFound } from "next/navigation";
import { banco } from "@/lib/servidor/banco";
import type { cotar } from "@/lib/cotacoes/motor";
import type { Entrada } from "@/lib/cotacoes/tipos";
import LogoPrado from "@/components/LogoPrado";
import Imprimir from "@/components/Imprimir";
import { Check, MessageCircle } from "lucide-react";
import { z } from "zod";

export const metadata = {
  title: "Proposta de proteção veicular",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
const dataBR = (s: string) => s.split("-").reverse().join("/");
const real = (n: number) =>
  (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
type Retrato = {
  cliente: { nome: string };
  entrada: Entrada;
  vendedor: { nome: string; whatsapp: string };
  resultado: ReturnType<typeof cotar>;
};
export default async function Proposta({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!z.uuid().safeParse(token).success) notFound();
  const { data, error } = await banco()
    .from("prado_cotacoes")
    .select("numero,retrato")
    .eq("token", token)
    .maybeSingle();
  if (error) throw Error("Não foi possível carregar a proposta.");
  if (!data) notFound();
  const {
    cliente,
    entrada: v,
    vendedor,
    resultado: r,
  } = data.retrato as Retrato;
  if (r.status !== "ok") notFound();
  const numero = String(data.numero).padStart(6, "0");
  const hoje = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const vencida = hoje > r.valida_ate;
  const wa =
    "https://wa.me/" +
    vendedor.whatsapp +
    "?text=" +
    encodeURIComponent(
      "Olá! " +
      (vencida ? "Quero atualizar" : "Tenho uma dúvida sobre") +
      " a proposta nº " +
      numero +
      ".",
    );
  return (
    <main className="mx-auto max-w-5xl px-3 py-5 text-sm text-navy sm:p-8 print:p-0">
      <div className="mb-4 flex justify-end print:hidden">
        <Imprimir />
      </div>
      <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm print:rounded-none print:border-none print:shadow-none">
        <header className="flex flex-wrap items-center justify-between gap-5 border-t-[6px] border-accent p-6 sm:p-9 print:p-3">
          <LogoPrado largura={146} />
          <div className="sm:text-right">
            <p className="font-semibold">Proposta nº {numero}</p>
            <p className="mt-1 text-muted">Cotação de {dataBR(v.data)}</p>
            <p
              className={
                vencida ? "font-bold text-danger" : "font-semibold text-success"
              }
            >
              {vencida ? "Vencida em " : "Válida até "}
              {dataBR(r.valida_ate)}
            </p>
          </div>
        </header>
        <section className="bg-navy p-6 text-white sm:p-9 print:border-y print:bg-white print:p-3 print:text-navy">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-200 print:text-navy">
            Proteção veicular
          </p>
          <h1 className="mt-2 break-words text-2xl font-bold sm:text-3xl print:text-lg">
            Proposta para {cliente.nome}
          </h1>
          <p className="mt-3 break-words text-base">
            {v.marca} {v.modelo} · {v.ano_modelo}
          </p>
          <p className="mt-1">
            Valor FIPE {real(v.valor_fipe_centavos)} · Circulação em {v.uf}
          </p>
        </section>
        {vencida && (
          <p className="bg-amber-50 p-5 font-medium text-amber-900">
            Esta proposta venceu. Fale com {vendedor.nome} para solicitar
            valores atualizados.
          </p>
        )}
        <div className="space-y-6 p-5 sm:p-9 print:space-y-3 print:p-2">
          <div
            className={
              "grid gap-5 print:gap-2 " +
              (r.planos.length > 1 ? "md:grid-cols-2 print:grid-cols-2" : "")
            }
          >
            {r.planos.map((p) => (
              <section
                key={p.plano}
                className={
                  "min-w-0 rounded-xl border-2 p-5 print:p-2 " +
                  (p.selecionado ? "border-accent" : "border-line")
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold print:text-base">
                    {p.nome}
                  </h2>
                  {p.selecionado && (
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-success">
                      Plano escolhido
                    </span>
                  )}
                </div>
                <p className="mt-2 text-muted">{p.descricao}</p>
                <p className="my-3 text-2xl font-bold print:my-1 print:text-lg">
                  {real(p.mensalidade_final_centavos)}
                  <span className="text-sm font-normal"> / mês</span>
                </p>
                <p className="text-xs leading-5 text-muted">
                  Mensalidade de tabela {real(p.mensalidade_original_centavos)}
                  {p.cupom_pct > 0 &&
                    " · Desconto de " + p.cupom_pct + "% sobre o total mensal"}
                </p>
                <p className="mt-1 font-medium">
                  Adesão única de {real(p.adesao_final_centavos)}
                </p>
                {p.adicionais
                  .filter((a) => a.marcado)
                  .map((a) => (
                    <p
                      key={a.adicional}
                      className="mt-2 text-xs font-medium text-success"
                    >
                      {a.nome} · {real(a.preco_centavos)} no total antes do
                      desconto
                    </p>
                  ))}
                <h3 className="my-4 border-t border-line pt-4 font-semibold print:my-1 print:pt-1">
                  {p.servicos.length} serviços incluídos
                </h3>
                <ul className="space-y-2 text-[13px] leading-5 print:space-y-0 print:text-[11px] print:leading-[14px]">
                  {p.servicos.map((s, i) => (
                    <li key={i} className="flex break-inside-avoid gap-2">
                      <Check
                        size={14}
                        className="mt-0.5 shrink-0 text-success print:hidden"
                      />
                      {s}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <section className="break-inside-avoid rounded-xl bg-slate-50 p-5 print:p-2">
            <h2 className="font-semibold">Participação em caso de evento</h2>
            <p className="mt-1 text-lg font-bold">
              {real(r.participacao.valor_centavos)}{" "}
              <span className="text-sm font-normal">
                {r.participacao.bps === null
                  ? "(valor fixo)"
                  : "(" + r.participacao.bps / 100 + "% da FIPE)"}
              </span>
            </p>
            {r.cobra_rastreador && <p>Esta faixa exige rastreador.</p>}
          </section>
          <footer className="flex break-inside-avoid flex-wrap items-center justify-between gap-4 border-t border-line pt-5 print:pt-2">
            <div>
              <strong>{vendedor.nome}</strong>
              <p>WhatsApp +{vendedor.whatsapp}</p>
            </div>
            <a href={wa} rel="noreferrer" className="action print:hidden">
              <MessageCircle size={18} />
              Falar com o vendedor
            </a>
          </footer>
        </div>
      </article>
    </main>
  );
}
