import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { POST } from "../../app/api/emitir/route";
import { cotar } from "./motor";
import { cenario, entrada } from "./cenario-teste";
import type { Entrada } from "./tipos";

// A rota e o SDK são reais. Substituímos a sessão e o transporte HTTP
// do Supabase por uma conexão ao PostgreSQL descartável deste arquivo.
vi.mock("@/lib/servidor/banco", () => ({
  perfil: async () => (autenticado ? vendedor : null),
  banco: () => cliente,
  catalogo: async () => catalogo,
}));

const vendedor = {
  id: randomUUID(),
  nome: "Consultor de teste",
  whatsapp: "5511900000000",
  papel: "vendedor",
};
let autenticado = true;
let catalogo = cenario();
const db = new PGlite();
const cliente = createClient("http://localhost:54321", "somente-teste", {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
  global: {
    fetch: async (url, init) => {
      const u = new URL(String(url));
      if (u.pathname !== "/rest/v1/prado_cotacoes")
        throw Error("Tabela inesperada");
      if (init?.method === "POST") {
        const { pedido, vendedor, token, retrato } = JSON.parse(
          String(init.body),
        );
        const { rows } = await db.query(
          "insert into prado_cotacoes(pedido,vendedor,token,retrato) values ($1,$2,$3,$4) returning numero,token",
          [pedido, vendedor, token, retrato],
        );
        return Response.json(rows[0], { status: 201 });
      }
      const filtro = (nome: string) =>
        u.searchParams.get(nome)?.replace(/^eq\./, "");
      const { rows } = await db.query(
        "select numero,token from prado_cotacoes where vendedor=$1 and pedido=$2",
        [filtro("vendedor"), filtro("pedido")],
      );
      return Response.json(rows);
    },
  },
});

beforeAll(async () => {
  await db.exec(
    "create schema auth; create table auth.users(id uuid primary key); create role anon; create role authenticated; create role service_role bypassrls;",
  );
  await db.exec(readFileSync("supabase/01-prado.sql", "utf8"));
  await db.query("insert into auth.users values ($1)", [vendedor.id]);
  await db.query("insert into prado_perfis values ($1,$2,$3,$4)", [
    vendedor.id,
    vendedor.nome,
    vendedor.whatsapp,
    vendedor.papel,
  ]);
}, 30000);
beforeEach(async () => {
  autenticado = true;
  catalogo = cenario();
  await db.exec(
    "reset role; truncate prado_cotacoes, prado_negociacoes restart identity; set role service_role;",
  );
});
afterAll(async () => {
  await db.close();
}, 15000);

function preparar(campos: Partial<Entrada> = {}) {
  const veiculo = { ...entrada, ...campos };
  return {
    pedido: randomUUID(),
    cliente: {
      nome: "Cliente de teste",
      celular: "11999999999",
      email: "teste@example.org",
    },
    placa: "ABC1D23",
    entrada: veiculo,
    previa: cotar(veiculo, catalogo),
  };
}
function emitir(corpo = preparar()) {
  return POST(
    new Request("http://localhost/api/emitir", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    }),
  );
}
async function registros() {
  return (
    await db.query<{
      numero: number;
      token: string | null;
      vendedor: string;
      criada_em: Date;
      retrato: unknown;
    }>(
      "select numero,token,vendedor,criada_em,retrato from prado_cotacoes order by numero",
    )
  ).rows;
}

it("R26 • grava o retrato com vendedor, veículo, plano, serviços, extras e desconto", async () => {
  const corpo = preparar({
    cupom_pct: 10,
    adicionais: { principal: ["extra"] },
    adesoes: { principal: 0 },
  });
  const res = await emitir(corpo);
  expect(res.status).toBe(200);
  const { token, numero } = await res.json();
  expect(token).toMatch(/^[0-9a-f-]{36}$/);
  expect(numero).toBe(1);
  const [registro] = await registros();
  expect(registro).toMatchObject({
    numero,
    token,
    vendedor: vendedor.id,
    criada_em: expect.any(Date),
    retrato: {
      cliente: corpo.cliente,
      placa: corpo.placa,
      entrada: corpo.entrada,
      vendedor: { nome: vendedor.nome, whatsapp: vendedor.whatsapp },
      resultado: {
        regional: "sudeste",
        tabela: "atual",
        categoria: "carro",
        faixa: [1500001, 5000000],
        participacao: { valor_centavos: 180611 },
        adesao_original_centavos: 24999,
        adesao_final_centavos: 0,
        planos: [
          { selecionado: false },
          {
            selecionado: true,
            nome: "PRINCIPAL",
            servicos: ["Reboque — 200 km", "Roubo"],
            adicionais: [
              { nome: "Extra", preco_centavos: 1500, marcado: true },
              { nome: "Reserva", preco_centavos: 3000, marcado: false },
            ],
            mensalidade_original_centavos: 20000,
            cupom_pct: 10,
            mensalidade_final_centavos: 19350,
            adesao_original_centavos: 24999,
            adesao_final_centavos: 0,
          },
        ],
      },
    },
  });
  expect(registro.retrato).toMatchObject({ resultado: corpo.previa });
  const { rows } = await db.query(
    "select n.etapa,n.vendedor from prado_negociacoes n join prado_cotacoes c on c.negociacao=n.id",
  );
  expect(rows).toEqual([{ etapa: "cotacao", vendedor: vendedor.id }]);
});
it("R26 • alterar a tabela só muda a próxima emissão", async () => {
  expect((await emitir()).status).toBe(200);
  const [original] = await registros();
  catalogo.tabelas[1].faixas[1].mensalidades.principal = 32123;
  catalogo.servicos[1].nome = "Guincho atualizado";
  expect((await emitir()).status).toBe(200);
  const [antiga, nova] = await registros();
  expect(antiga).toEqual(original);
  expect(nova.numero).toBe(2);
  expect(nova.token).not.toBe(antiga.token);
  const { rows } = await db.query(
    "select retrato#>>'{resultado,planos,1,mensalidade_final_centavos}' as preco,retrato#>>'{resultado,planos,1,servicos,0}' as servico from prado_cotacoes order by numero",
  );
  expect(rows).toEqual([
    { preco: "20000", servico: "Reboque — 200 km" },
    { preco: "32123", servico: "Guincho atualizado — 200 km" },
  ]);
});
it.each([
  "update prado_cotacoes set retrato='{}'",
  "delete from prado_cotacoes",
])("R26 • o gatilho impede %s", async (sql) => {
  expect((await emitir()).status).toBe(200);
  await db.exec("reset role");
  const original = await registros();
  await expect(db.exec(sql)).rejects.toThrow(/imutável/);
  expect(await registros()).toEqual(original);
});
it.each([
  { campos: { marca: "Sem marca" }, motivo: "nao_coberto" },
  { campos: { valor_fipe_centavos: 5000001 }, motivo: "acima_do_teto" },
  { campos: { ano_modelo: 2014 }, motivo: "ano_nao_coberto" },
  { campos: { modelo: "Lua" }, motivo: "sem_faixa" },
])("R26 • salva $motivo sem planos nem link", async ({ campos, motivo }) => {
  const res = await emitir(preparar(campos));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ numero: 1, token: null });
  expect(await registros()).toMatchObject([
    {
      token: null,
      retrato: { resultado: { status: "fora_da_tabela", planos: [], motivo } },
    },
  ]);
});
it("R26 • reenvio do mesmo pedido não duplica a negociação", async () => {
  const pedido = preparar();
  const primeira = await emitir(pedido);
  expect(primeira.status).toBe(200);
  expect(await (await emitir(pedido)).json()).toEqual(await primeira.json());
  expect(await registros()).toHaveLength(1);
  expect(
    (await db.query("select id from prado_negociacoes")).rows,
  ).toHaveLength(1);
});
it("R24/R26 • recusa mensalidade adulterada antes da gravação", async () => {
  const corpo = preparar();
  if (corpo.previa.status !== "ok") throw Error("Prévia indisponível");
  corpo.previa.planos[1].mensalidade_final_centavos = 1;
  expect((await emitir(corpo)).status).toBe(409);
  expect(await registros()).toHaveLength(0);
});
it("R26 • recusa prévia desatualizada após mudança da tabela", async () => {
  const corpo = preparar();
  catalogo.tabelas[1].faixas[1].mensalidades.principal += 1;
  expect((await emitir(corpo)).status).toBe(409);
  expect(await registros()).toHaveLength(0);
});
it("R26 • exige identificação do vendedor", async () => {
  autenticado = false;
  expect((await emitir()).status).toBe(401);
  expect(await registros()).toHaveLength(0);
});
