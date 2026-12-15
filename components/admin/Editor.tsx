import { useState } from "react";
import { centavos, ufs, type Config } from "@/lib/configuracoes";
import type { Edicao } from "@/lib/servidor/editar";

export const abas = {
  regionais: "Regionais",
  bases: "Bases",
  servicos: "Serviços",
  adicionais: "Adicionais",
  planos: "Planos",
  tabelas: "Tabelas de preços",
};
export type Aba = keyof typeof abas;
const dinheiro = (n: number) =>
  (n / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
function valor(
  nome: string,
  rotulo: string,
  n: number | null,
  opcional = false,
) {
  return (
    <label className="block min-w-0">
      {rotulo}
      <input
        className="field"
        name={nome}
        inputMode="decimal"
        required={!opcional}
        defaultValue={n === null ? "" : dinheiro(n)}
        placeholder={opcional ? "Usar padrão" : "0,00"}
      />
    </label>
  );
}
const titulo = (nome: string) => (
  <label className="block">
    Nome
    <input
      required
      maxLength={240}
      className="field"
      name="nome"
      defaultValue={nome}
    />
  </label>
);
const caixas = (
  lista: { id: string; nome: string }[],
  ativos: string[],
  campo: string,
) => (
  <div className="grid gap-2 sm:grid-cols-2">
    {lista.map((x) => (
      <label
        className="flex items-center gap-3 rounded-lg border border-line p-3"
        key={x.id}
      >
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-primary"
          name={campo}
          value={x.id}
          defaultChecked={ativos.includes(x.id)}
        />
        {x.nome}
      </label>
    ))}
  </div>
);
type Props = { c: Config; aba: Aba; id: string };
export function preparar({ c, aba, id }: Props, f: FormData): Edicao {
  const campo = (k: string) => String(f.get(k) ?? "").trim();
  const lista = (k: string) => f.getAll(k).map(String);
  const monetario = (k: string) => centavos(campo(k));
  const nome = campo("nome");
  const tipo = aba;
  switch (tipo) {
    case "regionais":
      return { tipo, id, nome, estados: lista("uf") };
    case "bases":
      return { tipo, id, nome, regionais: lista("reg") };
    case "servicos":
      return { tipo, id, nome };
    case "adicionais":
      return {
        tipo,
        id,
        nome,
        preco: monetario("preco"),
        conflitos: lista("conflito"),
      };
    case "planos":
      return {
        tipo,
        id,
        nome,
        descricao: campo("descricao"),
        regional: campo("regional"),
        servicos: lista("servico").map((servico) => ({
          servico,
          detalhe: campo("det-" + servico) || undefined,
        })),
        adicionais: lista("adicional").map((adicional) => ({
          adicional,
          preco_centavos: monetario("preco-" + adicional),
        })),
      };
    case "tabelas": {
      if (!f.has("indice"))
        return {
          tipo,
          id,
          nome,
          inicio: campo("inicio"),
          fim: campo("fim") || null,
          adesao: monetario("padrao"),
        };
      const indice = Number(campo("indice"));
      const faixa = c.tabelas.find((t) => t.id === id)!.faixas[indice];
      const mensalidades = Object.fromEntries(
        Object.keys(faixa.mensalidades).map((k) => [
          k,
          monetario("mensal-" + k),
        ]),
      );
      return {
        tipo: "faixa",
        id,
        indice,
        mensalidades,
        ate: monetario("ate"),
        rastreador: f.has("rastreador"),
        adesao: campo("adesao") ? monetario("adesao") : null,
        participacao:
          campo("regra") === "fixa"
            ? { tipo: "fixa", centavos: monetario("participacao") }
            : { tipo: "percentual", bps: monetario("participacao") },
      };
    }
  }
}
export function Editor({
  c,
  aba,
  id,
  sub,
  escolher,
}: Props & { sub: string; escolher: (valor: string) => void }) {
  const regional = sub || c.regionais[0].id;
  const indice = sub ? Number(sub) : -1;
  const [regra, alterar] = useState("");
  const regiao = c.regionais.find((r) => r.id === id);
  const item = c[aba].find((x) => x.id === id);
  if (aba === "regionais" && regiao)
    return (
      <>
        {titulo(regiao.nome)}
        <p className="text-muted">
          Selecione os estados que deseja transferir para esta regional. Para
          retirar um estado, abra a regional de destino.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
          {ufs.map((uf) => {
            const origem = c.regionais.find((r) => r.ufs.includes(uf));
            return (
              <label
                key={uf}
                className="flex items-center gap-2 rounded-lg border border-line p-2 has-checked:border-primary has-checked:bg-blue-50"
              >
                {origem === regiao && (
                  <input type="hidden" name="uf" value={uf} />
                )}
                <input
                  disabled={origem === regiao}
                  name="uf"
                  type="checkbox"
                  className="size-4 shrink-0 accent-primary"
                  defaultChecked={origem === regiao}
                  value={uf}
                />
                <span className="min-w-0">
                  <strong>{uf}</strong>
                  <span className="block truncate text-xs text-muted">
                    {origem?.nome}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </>
    );
  if (aba === "bases")
    return (
      <>
        {titulo(item!.nome)}
        <h3 className="font-semibold">Regionais atendidas</h3>
        {caixas(
          c.regionais,
          c.bases.find((x) => x.id === id)!.regionais,
          "reg",
        )}
      </>
    );
  if (aba === "servicos") return titulo(item?.nome ?? "");
  if (aba === "adicionais") {
    const a = c.adicionais.find((x) => x.id === id);
    return (
      <>
        {titulo(a?.nome ?? "")}
        {valor("preco", "Preço mensal (R$)", a?.preco_centavos ?? 0)}
        <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
          Alterar este preço substitui os valores de todas as regionais que
          oferecem o adicional. Para editar uma única composição, acesse Planos.
        </p>
        <h3 className="font-semibold">Não pode ser combinado com</h3>
        {caixas(
          c.adicionais.filter((x) => x.id !== id),
          a?.conflita_com ?? [],
          "conflito",
        )}
      </>
    );
  }
  if (aba === "planos") {
    const p = c.planos.find((x) => x.id === id)!;
    const comp = p.composicao[regional];
    const ordem = comp.servicos.map((s) => s.servico);
    const servicos = [
      ...ordem.map((id) => c.servicos.find((s) => s.id === id)!),
      ...c.servicos.filter((s) => !ordem.includes(s.id)),
    ];
    return (
      <>
        {titulo(p.nome)}
        <label className="block">
          Descrição
          <input
            name="descricao"
            className="field"
            required
            defaultValue={p.descricao}
          />
        </label>
        <label className="block">
          Composição da regional
          <select
            name="regional"
            className="field"
            value={regional}
            onChange={(e) => escolher(e.target.value)}
          >
            {c.regionais.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nome}
              </option>
            ))}
          </select>
        </label>
        <div key={regional}>
          <h3 className="mb-2 font-semibold">
            Adicionais oferecidos e preço mensal (R$)
          </h3>
          {c.adicionais.map((a) => {
            const atual = comp.adicionais.find((x) => x.adicional === a.id);
            return (
              <div
                key={a.id}
                className="grid grid-cols-[1fr_105px] items-center gap-2 border-b border-line py-2"
              >
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="adicional"
                    value={a.id}
                    defaultChecked={!!atual}
                  />
                  {a.nome}
                </label>
                <input
                  className="field mt-0"
                  name={"preco-" + a.id}
                  aria-label={"Preço de " + a.nome}
                  inputMode="decimal"
                  defaultValue={dinheiro(
                    atual?.preco_centavos ?? a.preco_centavos,
                  )}
                />
              </div>
            );
          })}
          <h3 className="mt-6 mb-2 font-semibold">Serviços incluídos</h3>
          {servicos.map((s) => (
            <div
              key={s.id}
              className="grid items-center gap-2 border-b border-line py-2 sm:grid-cols-2"
            >
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  name="servico"
                  value={s.id}
                  defaultChecked={ordem.includes(s.id)}
                />
                {s.nome}
              </label>
              <input
                className="field mt-0"
                aria-label={"Detalhe de " + s.nome}
                name={"det-" + s.id}
                defaultValue={
                  comp.servicos.find((x) => x.servico === s.id)?.detalhe ?? ""
                }
                placeholder="Detalhe opcional"
              />
            </div>
          ))}
        </div>
      </>
    );
  }
  const t = c.tabelas.find((t) => t.id === id)!;
  const f = t.faixas[indice];
  const modalidade = regra || f?.participacao.tipo;
  return (
    <>
      <label className="block">
        O que deseja editar?
        <select
          name="selecao"
          className="field"
          value={indice}
          onChange={(e) => {
            escolher(e.target.value);
          }}
        >
          <option value="-1">Vigência e adesão padrão</option>
          {c.categorias.map((cat) => (
            <optgroup key={cat.id} label={cat.nome}>
              {t.faixas.map(
                (x, i) =>
                  x.categoria === cat.id && (
                    <option key={i} value={i}>
                      {cat.nome} · R$ {dinheiro(x.fipe_de_centavos)} a{" "}
                      {dinheiro(x.fipe_ate_centavos)}
                    </option>
                  ),
              )}
            </optgroup>
          ))}
        </select>
      </label>
      {!f ? (
        <div className="space-y-4">
          {titulo(t.nome)}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="min-w-0">
              Início
              <input
                className="field"
                name="inicio"
                type="date"
                required
                defaultValue={t.vigente_de}
              />
            </label>
            <label className="min-w-0">
              Fim (opcional)
              <input
                className="field"
                name="fim"
                type="date"
                defaultValue={t.vigente_ate ?? ""}
              />
            </label>
          </div>
          {valor("padrao", "Adesão padrão (R$)", t.adesao_padrao_centavos)}
          <p className="text-muted">
            Se duas tabelas estiverem vigentes, vale a de início mais recente.
          </p>
        </div>
      ) : (
        <div key={indice} className="space-y-5">
          <input type="hidden" name="indice" value={indice} />
          <p className="text-muted">
            A faixa começa em R$ {dinheiro(f.fipe_de_centavos)}. O limite
            superior ajusta o início da próxima faixa da categoria em um
            centavo. Na última faixa, define o teto.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {valor("ate", "Limite superior da FIPE (R$)", f.fipe_ate_centavos)}
            {valor("adesao", "Adesão da faixa (R$)", f.adesao_centavos, true)}
            {Object.entries(f.mensalidades).map(([k, n]) => (
              <div key={k}>
                {valor(
                  "mensal-" + k,
                  "Mensalidade " +
                    c.planos.find((p) => p.id === k)?.nome +
                    " (R$)",
                  n,
                )}
              </div>
            ))}
            <label>
              Participação
              <select
                name="regra"
                className="field"
                value={modalidade}
                onChange={(e) => alterar(e.target.value)}
              >
                <option value="fixa">Fixa</option>
                <option value="percentual">Percentual da FIPE</option>
              </select>
            </label>
            <div key={modalidade}>
              {valor(
                "participacao",
                modalidade === "fixa" ? "Valor fixo (R$)" : "Percentual (%)",
                modalidade === f.participacao.tipo
                  ? f.participacao.tipo === "fixa"
                    ? f.participacao.centavos
                    : f.participacao.bps
                  : null,
              )}
            </div>
          </div>
          <label className="flex gap-2">
            <input
              type="checkbox"
              name="rastreador"
              defaultChecked={f.cobra_rastreador}
            />
            Exige rastreador
          </label>
        </div>
      )}
    </>
  );
}
