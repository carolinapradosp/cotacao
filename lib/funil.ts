export const etapas = [
  "novo",
  "cotacao",
  "negociacao",
  "venda",
  "perdida",
] as const;
export type Etapa = (typeof etapas)[number];
export const nomes: Record<Etapa, string> = {
  novo: "Novo lead",
  cotacao: "Cotação",
  negociacao: "Em negociação",
  venda: "Venda",
  perdida: "Perdida",
};
export type Negocio = {
  id: string;
  etapa: Etapa;
  criada_em: string;
  numero: number;
  token: string | null;
  cliente: string;
  placa: string;
  marca: string;
  modelo: string;
  responsavel: string;
  motivo: string | null;
  plano: string | null;
  mensalidade: number | null;
};
