import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { editar, type Edicao } from "./editar";
import { centavos, configuracoes } from "../configuracoes";
import type { Catalogo } from "../cotacoes/tipos";

const catalogo = (): Catalogo =>
  JSON.parse(readFileSync("data/dados.json", "utf8"));
it("mantém as listas de modelos no servidor", () => {
  expect(configuracoes(catalogo())).not.toHaveProperty("listas_de_veiculos");
});
it("transfere uma UF sem duplicar a cobertura", () => {
  const c = catalogo();
  editar(c, {
    tipo: "regionais",
    id: "sul",
    nome: "Sul",
    estados: ["PR", "SC", "RS", "SP"],
  });
  expect(
    c.regionais.filter((r) => r.ufs.includes("SP")).map((r) => r.id),
  ).toEqual(["sul"]);
});
it("rejeita vigência invertida", () => {
  const t = catalogo().tabelas[0];
  expect(() =>
    editar(catalogo(), {
      tipo: "tabelas",
      id: t.id,
      nome: t.nome,
      adesao: 0,
      inicio: "2026-12-10",
      fim: "2026-12-09",
    }),
  ).toThrow();
});
it("preserva os centavos e rejeita formato ambíguo", () => {
  expect(centavos("1.234,01")).toBe(123401);
  expect(centavos("0")).toBe(0);
  expect(() => centavos("12.34")).toThrow();
});
it("atualiza os preços das composições e os conflitos nos dois sentidos", () => {
  const c = catalogo();
  const [a, b] = c.adicionais;
  editar(c, {
    tipo: "adicionais",
    id: a.id,
    nome: a.nome,
    preco: 4001,
    conflitos: [b.id],
  });
  expect(b.conflita_com).toContain(a.id);
  const precos = c.planos.flatMap((p) =>
    Object.values(p.composicao).flatMap((x) =>
      x.adicionais
        .filter((y) => y.adicional === a.id)
        .map((y) => y.preco_centavos),
    ),
  );
  expect(new Set(precos)).toEqual(new Set([4001]));
});
it("impede sobreposição e reposiciona o limite inferior seguinte", () => {
  const c = catalogo(),
    t = c.tabelas[0],
    f = t.faixas[0];
  const e: Edicao = {
    tipo: "faixa",
    id: t.id,
    indice: 0,
    ate: 1500001,
    adesao: 0,
    rastreador: true,
    mensalidades: f.mensalidades,
    participacao: f.participacao,
  };
  editar(c, e);
  expect(t.faixas[1].fipe_de_centavos).toBe(1500002);
  expect(() =>
    editar(c, { ...e, ate: t.faixas[1].fipe_ate_centavos }),
  ).toThrow();
});
