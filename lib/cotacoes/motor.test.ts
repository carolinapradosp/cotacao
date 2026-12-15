import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { cotar } from "./motor";
import type { Entrada, Catalogo } from "./tipos";

const dados: Catalogo & {
  casos_de_conferencia: {
    casos: {
      id: string;
      entrada: Entrada;
      esperado: Record<string, unknown>;
    }[];
  };
} = JSON.parse(readFileSync("data/dados.json", "utf8"));
const casos = dados.casos_de_conferencia.casos;
it.each(casos)(
  "$id confere todos os campos fornecidos",
  ({ entrada, esperado }) => {
    expect(cotar(entrada, dados)).toMatchObject(esperado);
  },
);
const padrao = casos[0].entrada;
function simular(campos: Partial<Entrada>) {
  return cotar({ ...padrao, ...campos }, dados);
}
it("preserva adesão zero sem modificar a original", () => {
  expect(simular({ adesoes: { principal: 0 } })).toMatchObject({
    adesao_final_centavos: 0,
    adesao_original_centavos: 24999,
  });
});
it("rejeita cupom inválido", () =>
  expect(simular({ cupom_pct: 8 })).toMatchObject({
    codigo: "entrada_invalida",
  }));
it("rejeita base desconhecida", () =>
  expect(simular({ base: "inexistente" })).toMatchObject({
    codigo: "base_inexistente",
  }));
it("exige UF em base multirregional", () =>
  expect(simular({ uf: null })).toMatchObject({ codigo: "uf_obrigatoria" }));
it("não inventa preço para caminhão", () =>
  expect(simular({ tipo: "caminhao" })).toMatchObject({
    motivo: "sem_faixa",
    planos: [],
  }));
it("rejeita data inexistente", () =>
  expect(simular({ data: "2026-02-30" })).toMatchObject({
    codigo: "entrada_invalida",
  }));
it("aplica desconto depois dos extras", () =>
  expect(cotar({ ...casos[6].entrada, cupom_pct: 10 }, dados)).toMatchObject({
    planos: [
      { mensalidade_final_centavos: 23485 },
      { mensalidade_final_centavos: 19745 },
    ],
  }));
it("bloqueia conflito na composição", () => {
  const c = structuredClone(dados);
  c.adicionais.find((a) => a.id === "vidros_75")!.conflita_com = [
    "carro_reserva_mais_15_dias",
  ];
  expect(cotar(casos[6].entrada, c)).toMatchObject({
    codigo: "adicionais_conflitantes",
  });
});
it("reconhece um ano mínimo e preserva o limite informado", () => {
  const c = structuredClone(dados);
  const lista = c.listas_de_veiculos["sudeste-2026-09-30"];
  lista.carro.find((m) => m.marca.toUpperCase() === "HYUNDAI")!.ano_minimo =
    2020;
  expect(cotar(padrao, c)).toMatchObject({
    motivo: "ano_nao_coberto",
    cobre_desde: 2020,
  });
});

it("propaga a exigência de rastreador sem alterar o preço", () => {
  const c = structuredClone(dados);
  for (const t of c.tabelas)
    for (const f of t.faixas) f.cobra_rastreador = true;
  expect(cotar(padrao, c)).toMatchObject({
    ...casos[0].esperado,
    cobra_rastreador: true,
  });
});
it("usa a única regional da base quando a UF está ausente", () => {
  const c = {
    ...dados,
    bases: [{ id: padrao.base, nome: "Base de teste", regionais: ["sudeste"] }],
  };
  expect(cotar({ ...padrao, uf: null }, c)).toMatchObject(casos[0].esperado);
  expect(cotar({ ...padrao, uf: "pr" }, c)).toMatchObject({
    codigo: "regional_fora_da_base",
  });
});
it("muda de tabela na virada da vigência", () => {
  expect(simular({ data: "2026-09-29" })).toMatchObject({
    tabela: "sudeste-2026-09-18",
  });
  expect(simular({ data: "2026-09-30" })).toMatchObject({
    tabela: "sudeste-2026-09-30",
  });
});
