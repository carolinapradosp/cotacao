export interface Entrada {
  data: string;
  base: string;
  uf?: string | null;
  tipo: "carro" | "moto" | "caminhao";
  marca: string;
  modelo: string;
  ano_modelo?: number | null;
  valor_fipe_centavos: number;
  plano?: string | null;
  adicionais?: Record<string, string[]>;
  adesoes?: Record<string, number>;
  cupom_pct?: number | null;
}
type Item = { id: string; nome: string };
type Marca = {
  marca: string;
  ano_minimo: number | null;
  familias: string[];
  versoes: string[];
};
type Composicao = {
  servicos: { servico: string; detalhe?: string | null }[];
  adicionais: { adicional: string; preco_centavos: number }[];
};
type Faixa = {
  categoria: string;
  fipe_de_centavos: number;
  fipe_ate_centavos: number;
  adesao_centavos: number | null;
  participacao:
    { tipo: "fixa"; centavos: number } | { tipo: "percentual"; bps: number };
  cobra_rastreador: boolean;
  mensalidades: Record<string, number>;
};
export interface Catalogo {
  regionais: (Item & { ufs: string[] })[];
  bases: (Item & { regionais: string[] })[];
  categorias: (Item & { tipo_veiculo: string; desempate: number })[];
  servicos: Item[];
  adicionais: (Item & { conflita_com: string[]; preco_centavos: number })[];
  planos: (Item & {
    descricao: string;
    ordem: number;
    regionais: string[];
    composicao: Record<string, Composicao>;
  })[];
  tabelas: (Item & {
    regional: string;
    vigente_de: string;
    vigente_ate: string | null;
    adesao_padrao_centavos: number;
    lista_de_veiculos: string;
    faixas: Faixa[];
  })[];
  listas_de_veiculos: Record<string, Record<string, Marca[]>>;
}
