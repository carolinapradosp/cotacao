import type { Etapa, Negocio } from "./funil";

const dia = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });
export function resumo(itens: Negocio[], referencia: Date) {
  const hoje = dia.format(referencia);
  const porEtapa: Record<Etapa, number> = {
    novo: 0,
    cotacao: 0,
    negociacao: 0,
    venda: 0,
    perdida: 0,
  };
  let propostasHoje = 0;
  for (const item of itens) {
    porEtapa[item.etapa]++;
    if (item.token && dia.format(new Date(item.criada_em)) === hoje)
      propostasHoje++;
  }
  return {
    porEtapa,
    propostasHoje,
    abertas: porEtapa.novo + porEtapa.cotacao + porEtapa.negociacao,
    recentes: [...itens]
      .sort(
        (a, b) =>
          Date.parse(b.criada_em) - Date.parse(a.criada_em) ||
          b.numero - a.numero,
      )
      .slice(0, 5),
  };
}
