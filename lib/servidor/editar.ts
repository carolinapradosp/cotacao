import { z } from "zod";
import type { Catalogo } from "../cotacoes/tipos";
import { ufs } from "../configuracoes";
const texto = z.string().trim().min(1).max(240);
const valor = z.int().min(0).max(1000000000);
const ids = z
  .array(texto)
  .max(300)
  .refine((a) => new Set(a).size === a.length);
const base = { id: texto, nome: texto };
export const edicao = z.discriminatedUnion("tipo", [
  z.object({ ...base, tipo: z.literal("regionais"), estados: ids }),
  z.object({ ...base, tipo: z.literal("bases"), regionais: ids }),
  z.object({ ...base, tipo: z.literal("servicos") }),
  z.object({
    ...base,
    tipo: z.literal("adicionais"),
    preco: valor,
    conflitos: ids,
  }),
  z.object({
    ...base,
    tipo: z.literal("planos"),
    descricao: texto,
    regional: texto,
    servicos: z
      .array(
        z.object({
          servico: texto,
          detalhe: z.string().trim().max(500).optional(),
        }),
      )
      .min(1),
    adicionais: z.array(z.object({ adicional: texto, preco_centavos: valor })),
  }),
  z.object({
    ...base,
    tipo: z.literal("tabelas"),
    inicio: z.iso.date(),
    fim: z.iso.date().nullable(),
    adesao: valor,
  }),
  z.object({
    tipo: z.literal("faixa"),
    id: texto,
    indice: z.int().nonnegative(),
    ate: valor,
    adesao: valor.nullable(),
    rastreador: z.boolean(),
    mensalidades: z.record(texto, valor),
    participacao: z.union([
      z.object({ tipo: z.literal("fixa"), centavos: valor }),
      z.object({
        tipo: z.literal("percentual"),
        bps: z.int().min(0).max(10000),
      }),
    ]),
  }),
]);
export type Edicao = z.infer<typeof edicao>;
function buscar<T extends { id: string }>(lista: T[], id: string) {
  const item = lista.find((x) => x.id === id);
  if (!item) throw Error("Registro inexistente. Recarregue o catálogo.");
  return item;
}
function conferir(lista: { id: string }[], valores: string[]) {
  if (new Set(valores).size !== valores.length)
    throw Error("Há itens repetidos.");
  valores.forEach((id) => buscar(lista, id));
}
// Recebe o catálogo privado lido do banco. Somente a edição validada vem do navegador.
export function editar(c: Catalogo, e: Edicao) {
  switch (e.tipo) {
    case "regionais": {
      const reg = buscar(c.regionais, e.id);
      if (!e.estados.length || e.estados.some((x) => !ufs.includes(x)))
        throw Error("Selecione pelo menos uma UF válida.");
      if (reg.ufs.some((x) => !e.estados.includes(x)))
        throw Error("Para retirar uma UF, selecione-a na regional de destino.");
      reg.nome = e.nome;
      for (const r of c.regionais)
        if (r !== reg) r.ufs = r.ufs.filter((uf) => !e.estados.includes(uf));
      reg.ufs = e.estados;
      break;
    }
    case "bases": {
      if (!e.regionais.length)
        throw Error("Selecione uma regional para a base.");
      conferir(c.regionais, e.regionais);
      Object.assign(buscar(c.bases, e.id), {
        nome: e.nome,
        regionais: e.regionais,
      });
      break;
    }
    case "servicos": {
      if (e.id === "novo")
        c.servicos.push({ id: crypto.randomUUID(), nome: e.nome });
      else buscar(c.servicos, e.id).nome = e.nome;
      break;
    }
    case "adicionais": {
      conferir(c.adicionais, e.conflitos);
      if (e.id === "novo")
        c.adicionais.push({
          id: crypto.randomUUID(),
          nome: e.nome,
          preco_centavos: e.preco,
          conflita_com: [],
        });
      const item =
        e.id === "novo"
          ? c.adicionais[c.adicionais.length - 1]
          : buscar(c.adicionais, e.id);
      if (e.conflitos.includes(item.id))
        throw Error("O adicional não pode conflitar consigo mesmo.");
      for (const outro of c.adicionais) {
        outro.conflita_com = outro.conflita_com.filter((id) => id !== item.id);
        if (e.conflitos.includes(outro.id)) outro.conflita_com.push(item.id);
      }
      if (e.preco !== item.preco_centavos) {
        for (const p of c.planos)
          for (const comp of Object.values(p.composicao))
            for (const a of comp.adicionais)
              if (a.adicional === item.id) a.preco_centavos = e.preco;
      }
      Object.assign(item, {
        nome: e.nome,
        preco_centavos: e.preco,
        conflita_com: e.conflitos,
      });
      break;
    }
    case "planos": {
      const p = buscar(c.planos, e.id);
      if (!p.regionais.includes(e.regional))
        throw Error("Regional indisponível.");
      conferir(
        c.servicos,
        e.servicos.map((x) => x.servico),
      );
      conferir(
        c.adicionais,
        e.adicionais.map((x) => x.adicional),
      );
      p.nome = e.nome;
      p.descricao = e.descricao;
      p.composicao[e.regional] = {
        servicos: e.servicos,
        adicionais: e.adicionais,
      };
      break;
    }
    case "tabelas": {
      const t = buscar(c.tabelas, e.id);
      if (e.fim && e.fim < e.inicio)
        throw Error("O fim da vigência deve ser igual ou posterior ao início.");
      if (
        c.tabelas.some(
          (x) =>
            x.id !== t.id &&
            x.regional === t.regional &&
            x.vigente_de === e.inicio,
        )
      )
        throw Error("Já existe uma tabela com esse início nessa regional.");
      Object.assign(t, {
        nome: e.nome,
        vigente_de: e.inicio,
        vigente_ate: e.fim,
        adesao_padrao_centavos: e.adesao,
      });
      break;
    }
    case "faixa": {
      const t = buscar(c.tabelas, e.id);
      const f = t.faixas[e.indice];
      if (!f) throw Error("Faixa desconhecida.");
      const proximas = t.faixas
        .slice(e.indice + 1)
        .filter((x) => x.categoria === f.categoria);
      const proxima = proximas[0];
      if (
        e.ate < f.fipe_de_centavos ||
        (proxima && e.ate >= proxima.fipe_ate_centavos)
      )
        throw Error("O limite deve preservar a faixa atual e a próxima.");
      const chaves = Object.keys(f.mensalidades);
      if (
        Object.keys(e.mensalidades).length !== chaves.length ||
        chaves.some((id) => !Object.hasOwn(e.mensalidades, id))
      )
        throw Error("Confira as mensalidades da faixa.");
      if (proxima) proxima.fipe_de_centavos = e.ate + 1;
      else
        Object.assign(t, {
          teto_centavos: {
            ...("teto_centavos" in t
              ? (t.teto_centavos as Record<string, number>)
              : {}),
            [f.categoria]: e.ate,
          },
        });
      Object.assign(f, {
        fipe_ate_centavos: e.ate,
        adesao_centavos: e.adesao,
        cobra_rastreador: e.rastreador,
        participacao: e.participacao,
        mensalidades: e.mensalidades,
      });
    }
  }
  return c;
}
