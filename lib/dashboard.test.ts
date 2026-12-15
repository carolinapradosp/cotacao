import { it, expect } from "vitest";
import { resumo } from "./dashboard";
import type { Negocio } from "./funil";
const agora = new Date("2026-12-15T15:00:00Z");
function item(numero: number, campos: Partial<Negocio> = {}): Negocio {
  return {
    numero,
    id: String(numero),
    etapa: "cotacao",
    criada_em: agora.toISOString(),
    token: "teste",
    cliente: "Cliente",
    placa: "ABC1234",
    modelo: "Modelo",
    marca: "Marca",
    responsavel: "Vendedor",
    motivo: null,
    plano: "Principal",
    mensalidade: 10000,
    ...campos,
  };
}
it("usa a virada do dia em São Paulo", () => {
  const lista = [
    item(1, { criada_em: "2026-12-15T02:59:59Z" }),
    item(2, { criada_em: "2026-12-15T03:00:00Z" }),
  ];
  expect(resumo(lista, agora).propostasHoje).toBe(1);
});
it("exclui registros sem proposta da contagem diária", () => {
  expect(resumo([item(1, { token: null })], agora).propostasHoje).toBe(0);
});
it("separa etapas abertas e encerradas", () => {
  const r = resumo(
    [
      item(1),
      item(2, { etapa: "venda" }),
      item(3, { etapa: "perdida" }),
      item(4, { etapa: "negociacao" }),
      item(5, { etapa: "novo" }),
    ],
    agora,
  );
  expect(r.abertas).toBe(3);
  expect(r.porEtapa).toEqual({
    novo: 1,
    cotacao: 1,
    negociacao: 1,
    venda: 1,
    perdida: 1,
  });
});
it("ordena as cinco mais recentes sem alterar a lista", () => {
  const lista = Array.from({ length: 7 }, (_, i) => item(i));
  expect(resumo(lista, agora).recentes.map((i) => i.numero)).toEqual([
    6, 5, 4, 3, 2,
  ]);
  expect(lista[0].numero).toBe(0);
});
it("inicia com zeros sem negociações", () =>
  expect(resumo([], agora)).toMatchObject({
    abertas: 0,
    propostasHoje: 0,
    recentes: [],
  }));
