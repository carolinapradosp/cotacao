import { expect, it } from "vitest";
import { cotar } from "./motor";
import { cenario, entrada, marca } from "./cenario-teste";
import type { Entrada } from "./tipos";
function simular(campos: Partial<Entrada> = {}, c = cenario()) {
  return cotar({ ...entrada, ...campos }, c);
}
function ok(campos: Partial<Entrada> = {}, c = cenario()) {
  const r = simular(campos, c);
  if (r.status !== "ok") throw Error(JSON.stringify(r));
  return r;
}
function erro(codigo: string) {
  return { status: "erro", codigo };
}
function fora(motivo: string) {
  return { status: "fora_da_tabela", motivo, planos: [] };
}

it("R1 • reconhece UF em minúsculas", () =>
  expect(ok({ uf: "sp" }).regional).toBe("sudeste"));
it("R1 • rejeita UF sem regional", () =>
  expect(simular({ uf: "XX" })).toEqual(erro("uf_sem_regional")));
it("R2 • infere a regional única sem UF", () =>
  expect(ok({ base: "local", uf: undefined }).regional).toBe("sudeste"));
it("R2 • exige UF para base múltipla", () =>
  expect(simular({ uf: "" })).toEqual(erro("uf_obrigatoria")));
it("R3 • bloqueia regional incompatível", () =>
  expect(simular({ uf: "PR", base: "local" })).toEqual(
    erro("regional_fora_da_base"),
  ));
it("R3 • rejeita base desconhecida", () =>
  expect(simular({ base: "outra" })).toEqual(erro("base_inexistente")));
it("R4 • rejeita data sem tabela vigente", () =>
  expect(simular({ data: "2026-09-17" })).toEqual(erro("sem_tabela_vigente")));
it.each(["2026-09-18", "2026-09-29"])(
  "R4 • inclui a ponta %s da vigência",
  (data) => expect(ok({ data }).tabela).toBe("anterior"),
);
it("R4 • usa a vigência com início mais recente quando há sobreposição", () => {
  const c = cenario();
  c.tabelas[0].vigente_ate = null;
  expect(ok({}, c).tabela).toBe("atual");
});
it("R5 • separa moto de carro com a mesma marca e modelo", () => {
  const r = ok({ tipo: "moto", plano: "motocicleta" });
  expect(r.categoria).toBe("moto");
  expect(r.planos.map((p) => p.plano)).toEqual(["motocicleta"]);
});
it("R5 • caminhão dispensa lista de marcas", () => {
  const c = cenario();
  c.listas_de_veiculos = {};
  expect(simular({ tipo: "caminhao" }, c)).toMatchObject({
    ...fora("sem_faixa"),
    categoria: "caminhao",
  });
});
it("R6 • mesmo veículo muda de categoria conforme a lista vigente", () => {
  expect(ok({ data: "2026-09-29" }).categoria).toBe("importado");
  expect(ok({ data: "2026-09-30" }).categoria).toBe("carro");
});
it("R7 • normaliza acentos, pontuação, espaços e caixa nos dois lados", () => {
  const c = cenario();
  c.listas_de_veiculos.nova.carro = [marca([], ["Sól-Plus 2.0"])];
  expect(ok({ marca: " Aú-rorA!", modelo: "SOL plus/20" }, c).categoria).toBe(
    "carro",
  );
});
it("R8 • versão exata vence família mesmo com desempate pior", () => {
  const c = cenario();
  const l = c.listas_de_veiculos.nova;
  l.carro = [marca([], [entrada.modelo])];
  l.importado = [marca([entrada.modelo])];
  expect(ok({}, c).categoria).toBe("carro");
});
it("R8 • família mais longa vence antes do desempate", () => {
  const c = cenario();
  const l = c.listas_de_veiculos.nova;
  l.importado = [marca(["Sol Plus"])];
  l.caminhonete_especial = [marca(["Sol"])];
  expect(ok({}, c).categoria).toBe("importado");
});
it("R8 • desempata prefixos iguais pela menor prioridade numérica", () => {
  const c = cenario();
  c.listas_de_veiculos.nova.caminhonete_especial = [marca(["SOL"])];
  expect(ok({}, c).categoria).toBe("caminhonete_especial");
});
it("R8 • não usa família de outra marca nem trecho no meio", () => {
  expect(simular({ marca: "Outra" })).toMatchObject(fora("nao_coberto"));
  expect(simular({ modelo: "Super Sol" })).toMatchObject(fora("nao_coberto"));
});
it("R9 • informa o mínimo ao recusar um veículo antigo", () =>
  expect(simular({ ano_modelo: 2014 })).toMatchObject({
    ...fora("ano_nao_coberto"),
    cobre_desde: 2015,
  }));
it.each([2015, undefined])(
  "R9 • aceita o ano mínimo ou ausente (%s)",
  (ano_modelo) => expect(ok({ ano_modelo }).categoria).toBe("carro"),
);
it.each([
  [0, 8000],
  [1500000, 8000],
  [1500001, 10005],
])(
  "R10 • FIPE de %i centavos cai na faixa correta",
  (valor_fipe_centavos, preco) =>
    expect(
      ok({ valor_fipe_centavos }).planos[0].mensalidade_original_centavos,
    ).toBe(preco),
);
it("R10 • van conhecida sem faixa retorna o motivo", () =>
  expect(simular({ modelo: "Lua" })).toMatchObject({
    ...fora("sem_faixa"),
    categoria: "van",
  }));
it("R11 • aceita o teto exato", () =>
  expect(ok({ valor_fipe_centavos: 5000000 }).faixa).toEqual([
    1500001, 5000000,
  ]));
it("R11 • recusa um centavo acima do teto", () =>
  expect(simular({ valor_fipe_centavos: 5000001 })).toMatchObject({
    ...fora("acima_do_teto"),
    teto_centavos: 5000000,
  }));
it("R12 • ordena por ordem comercial e exclui plano sem regional ou preço", () => {
  const c = cenario();
  expect(ok({}, c).planos.map((p) => p.plano)).toEqual([
    "essencial",
    "principal",
  ]);
  c.planos[1].regionais = ["sul"];
  expect(ok({}, c).planos.map((p) => p.plano)).toEqual(["principal"]);
});
it("R13 • rejeita plano escolhido indisponível", () =>
  expect(simular({ plano: "motocicleta" })).toEqual(
    erro("plano_indisponivel"),
  ));
it("R13 • faixa sem mensalidades gera erro", () => {
  const c = cenario();
  c.tabelas[1].faixas[1].mensalidades = {};
  expect(simular({}, c)).toEqual(erro("sem_plano_na_faixa"));
});
it.each([
  [null, 24999],
  [0, 0],
  [12345, 12345],
] as const)(
  "R14 • adesão da faixa %s e padrão da tabela",
  (valor, esperado) => {
    const c = cenario();
    c.tabelas[1].faixas[1].adesao_centavos = valor;
    expect(ok({}, c).planos.map((p) => p.adesao_original_centavos)).toEqual([
      esperado,
      esperado,
    ]);
  },
);
it("R15 • aplica valor fixo e percentual à FIPE", () => {
  expect(ok({ valor_fipe_centavos: 1000000 }).participacao).toEqual({
    tipo: "fixa",
    bps: null,
    valor_centavos: 150000,
  });
  expect(ok({ valor_fipe_centavos: 3000000 }).participacao).toEqual({
    tipo: "percentual",
    bps: 700,
    valor_centavos: 210000,
  });
});
it("R16 • rastreador não altera nenhum valor", () => {
  const c = cenario();
  c.tabelas[1].faixas[1].cobra_rastreador = true;
  expect(ok({}, c)).toEqual({ ...ok(), cobra_rastreador: true });
});
it("R17 • 7% de R$ 25.801,50 arredonda para R$ 1.806,11", () =>
  expect(ok().participacao.valor_centavos).toBe(180611));
it("R17 • arredonda para baixo quando a fração é menor que meio centavo", () =>
  expect(ok({ valor_fipe_centavos: 2580149 }).participacao.valor_centavos).toBe(
    180610,
  ));
it("R17 • cupom arredonda meio centavo para cima", () =>
  expect(ok({ cupom_pct: 10 }).planos[0].mensalidade_final_centavos).toBe(
    9005,
  ));
it("R18 • mantém ordem, detalhes e composição regional", () => {
  expect(ok().planos[0].servicos).toEqual(["Reboque — 200 km", "Roubo"]);
  expect(ok({ uf: "PR" }).planos[0].servicos).toEqual(["Roubo"]);
});
it("R19 • ignora adicionais inexistentes ou não oferecidos", () => {
  const r = ok({
    uf: "PR",
    adicionais: { essencial: ["extra", "inexistente"] },
  });
  expect(r.planos[0]).toMatchObject({
    adicionais: [],
    adicionais_marcados: [],
    adicionais_centavos: 0,
  });
});
it("R20 • cobra uma vez o preço regional apenas no plano marcado", () => {
  const [e, p] = ok({ adicionais: { essencial: ["extra", "extra"] } }).planos;
  expect(e).toMatchObject({
    adicionais_centavos: 1500,
    mensalidade_original_centavos: 10005,
    mensalidade_final_centavos: 11505,
    adesao_final_centavos: 24999,
  });
  expect(p.mensalidade_final_centavos).toBe(20000);
});
it("R21 • bloqueia conflito no mesmo plano e permite em planos distintos", () => {
  expect(simular({ adicionais: { principal: ["reserva", "extra"] } })).toEqual(
    erro("adicionais_conflitantes"),
  );
  expect(
    ok({
      adicionais: { principal: ["reserva"], essencial: ["extra"] },
    }).planos.map((p) => p.adicionais_centavos),
  ).toEqual([1500, 3000]);
});
it.each([
  [5, 10930, 19000],
  [10, 10355, 18000],
  [15, 9779, 17000],
])(
  "R22 • cupom de %i%% após adicionais em todos os planos",
  (cupom_pct, x, y) => {
    const r = ok({ cupom_pct, adicionais: { essencial: ["extra"] } });
    expect(r.planos.map((p) => p.mensalidade_final_centavos)).toEqual([x, y]);
    expect(r.adesao_final_centavos).toBe(24999);
    expect(r.participacao.valor_centavos).toBe(180611);
  },
);
it.each([0, -5, 8, 20])("R22 • rejeita percentual %i", (cupom_pct) =>
  expect(simular({ cupom_pct })).toEqual(erro("entrada_invalida")),
);
it("R23 • guarda original, aceita zero e usa a adesão do plano escolhido", () => {
  const adesoes = { essencial: 0, principal: 9999 };
  const r = ok({ adesoes });
  expect(r.adesao_final_centavos).toBe(9999);
  expect(
    r.planos.map((p) => [p.adesao_original_centavos, p.adesao_final_centavos]),
  ).toEqual([
    [24999, 0],
    [24999, 9999],
  ]);
  expect(ok({ adesoes, plano: null }).adesao_final_centavos).toBe(24999);
});
it("R23 • rejeita adesão negativa", () =>
  expect(simular({ adesoes: { principal: -1 } })).toEqual(
    erro("entrada_invalida"),
  ));
it("R24 • valores manuais de mensalidade não substituem os cálculos", () => {
  const alterada = {
    ...entrada,
    mensalidade_centavos: 1,
    mensalidade_final_centavos: 1,
  };
  expect(cotar(alterada, cenario())).toEqual(ok());
});
it.each([
  ["2026-12-28", "2027-01-04"],
  ["2028-02-22", "2028-02-29"],
  ["2027-02-22", "2027-03-01"],
])("R25 • soma 7 dias a %s", (data, fim) =>
  expect(ok({ data }).valida_ate).toBe(fim),
);
