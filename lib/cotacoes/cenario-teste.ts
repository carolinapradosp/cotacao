import type { Catalogo, Entrada } from "./tipos";

// Dados fictícios e independentes do catálogo da empresa.
export const entrada: Entrada = {
  data: "2026-12-14",
  base: "geral",
  uf: "SP",
  tipo: "carro",
  marca: "AURORA",
  modelo: "Sol Plus 2.0",
  ano_modelo: 2020,
  valor_fipe_centavos: 2580150,
  plano: "principal",
};
export function marca(
  familias: string[] = [],
  versoes: string[] = [],
  ano_minimo: number | null = null,
) {
  return { marca: "Áurora", ano_minimo, familias, versoes };
}
export function cenario(): Catalogo {
  const faixa: Catalogo["tabelas"][number]["faixas"][number] = {
    categoria: "carro",
    fipe_de_centavos: 1500001,
    fipe_ate_centavos: 5000000,
    adesao_centavos: null,
    participacao: { tipo: "percentual", bps: 700 },
    cobra_rastreador: false,
    mensalidades: { essencial: 10005, principal: 20000 },
  };
  const faixas: (typeof faixa)[] = [
    {
      ...faixa,
      fipe_de_centavos: 0,
      fipe_ate_centavos: 1500000,
      participacao: { tipo: "fixa", centavos: 150000 },
      mensalidades: { essencial: 8000, principal: 12000 },
    },
    faixa,
    ...["importado", "caminhonete_especial"].map((categoria) => ({
      ...faixa,
      categoria,
      mensalidades: { principal: 30000 },
    })),
    { ...faixa, categoria: "moto", mensalidades: { motocicleta: 9000 } },
  ];
  const tabela = {
    id: "atual",
    nome: "Atual",
    regional: "sudeste",
    vigente_de: "2026-09-30",
    vigente_ate: null,
    adesao_padrao_centavos: 24999,
    lista_de_veiculos: "nova",
    faixas,
  };
  const planos = ["principal", "essencial", "motocicleta"].map((id, i) => ({
    id,
    nome: id.toUpperCase(),
    descricao: "Teste",
    ordem: [2, 1, 3][i],
    regionais: ["sudeste", "sul"],
    composicao: {
      sudeste: {
        servicos: [
          { servico: "reboque", detalhe: "200 km" },
          { servico: "roubo" },
        ],
        adicionais: [
          { adicional: "extra", preco_centavos: 1500 },
          { adicional: "reserva", preco_centavos: 3000 },
        ],
      },
      sul: { servicos: [{ servico: "roubo" }], adicionais: [] },
    },
  }));
  return {
    regionais: [
      { id: "sudeste", nome: "Sudeste", ufs: ["SP"] },
      { id: "sul", nome: "Sul", ufs: ["PR"] },
    ],
    bases: [
      { id: "geral", nome: "Geral", regionais: ["sudeste", "sul"] },
      { id: "local", nome: "Local", regionais: ["sudeste"] },
    ],
    categorias: [
      "carro",
      "importado",
      "caminhonete_especial",
      "van",
      "moto",
      "caminhao",
    ].map((id, i) => ({
      id,
      nome: id,
      tipo_veiculo: i < 4 ? "carro" : id,
      desempate: [4, 3, 1, 2, 1, 1][i],
    })),
    planos,
    servicos: [
      { id: "roubo", nome: "Roubo" },
      { id: "reboque", nome: "Reboque" },
    ],
    adicionais: [
      {
        id: "extra",
        nome: "Extra",
        preco_centavos: 9999,
        conflita_com: ["reserva"],
      },
      {
        id: "reserva",
        nome: "Reserva",
        preco_centavos: 3000,
        conflita_com: [],
      },
    ],
    tabelas: [
      {
        ...structuredClone(tabela),
        id: "anterior",
        vigente_de: "2026-09-18",
        vigente_ate: "2026-09-29",
        lista_de_veiculos: "velha",
      },
      tabela,
      { ...structuredClone(tabela), id: "sul", regional: "sul" },
    ],
    listas_de_veiculos: {
      nova: {
        carro: [marca(["SOL"], [], 2015)],
        moto: [marca(["SOL"])],
        van: [marca(["LUA"])],
      },
      velha: { importado: [marca(["SOL"])] },
    },
  };
}
