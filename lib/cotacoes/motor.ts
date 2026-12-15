import type { Catalogo, Entrada } from "./tipos";

function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

// R5–R9. A versão exata tem prioridade sobre qualquer prefixo.
function classificar(e: Entrada, c: Catalogo, lista: string) {
  if (e.tipo === "caminhao") return { id: "caminhao", minimo: null };
  const marca = normalizar(e.marca),
    modelo = normalizar(e.modelo);
  const candidatos = [];
  for (const cat of c.categorias) {
    if (cat.tipo_veiculo !== e.tipo) continue;
    for (const item of c.listas_de_veiculos[lista][cat.id] ?? []) {
      if (normalizar(item.marca) !== marca) continue;
      const exata = item.versoes.some((v) => normalizar(v) === modelo);
      const tamanho = exata
        ? modelo.length + 1
        : item.familias
            .map(normalizar)
            .reduce(
              (n, f) => (modelo.startsWith(f) ? Math.max(n, f.length) : n),
              0,
            );
      if (tamanho)
        candidatos.push({
          id: cat.id,
          minimo: item.ano_minimo,
          tamanho,
          ordem: cat.desempate,
        });
    }
  }
  return candidatos
    .sort((a, b) => b.tamanho - a.tamanho || a.ordem - b.ordem)
    .at(0);
}

function validade(data: string) {
  const dia = new Date(data + "T00:00:00Z");
  if (
    !Number.isFinite(dia.getTime()) ||
    dia.toISOString().slice(0, 10) !== data
  )
    return null;
  dia.setUTCDate(dia.getUTCDate() + 7);
  return dia.toISOString().slice(0, 10);
}

// R17. Os dois divisores usados são pares e os valores são não negativos.
function arredondar(n: number, d: number) {
  return Math.floor((n + d / 2) / d);
}
function erro(codigo: string) {
  return { status: "erro" as const, codigo };
}
function dinheiro(n: number) {
  return Number.isSafeInteger(n) && n >= 0;
}

export function cotar(e: Entrada, c: Catalogo) {
  const valida_ate = validade(e.data);
  const valor = e.valor_fipe_centavos;
  const cupom = e.cupom_pct ?? 0;
  if (
    !valida_ate ||
    !dinheiro(valor) ||
    !["carro", "moto", "caminhao"].includes(e.tipo) ||
    (e.cupom_pct != null && ![5, 10, 15].includes(cupom)) ||
    !Object.values(e.adesoes ?? {}).every(dinheiro) ||
    (e.ano_modelo != null && !Number.isInteger(e.ano_modelo)) ||
    !e.marca?.trim() ||
    !e.modelo?.trim()
  )
    return erro("entrada_invalida");

  // R1–R4. Datas ISO permitem comparação direta, incluindo as extremidades.
  const base = c.bases.find((b) => b.id === e.base);
  if (!base) return erro("base_inexistente");
  const uf = e.uf?.trim().toUpperCase();
  if (!uf && base.regionais.length !== 1) return erro("uf_obrigatoria");
  const regional = uf
    ? c.regionais.find((r) => r.ufs.some((u) => u.toUpperCase() === uf))?.id
    : base.regionais[0];
  if (!regional) return erro("uf_sem_regional");
  if (!base.regionais.includes(regional)) return erro("regional_fora_da_base");
  const t = c.tabelas
    .filter(
      (t) =>
        t.regional === regional &&
        t.vigente_de <= e.data &&
        (!t.vigente_ate || e.data <= t.vigente_ate),
    )
    .sort((a, b) => b.vigente_de.localeCompare(a.vigente_de))[0];
  if (!t) return erro("sem_tabela_vigente");

  const veiculo = classificar(e, c, t.lista_de_veiculos);
  const contexto = { regional, tabela: t.id, categoria: veiculo?.id ?? null };
  function fora(
    motivo: string,
    teto_centavos: number | null = null,
    cobre_desde: number | null = null,
  ) {
    return {
      ...contexto,
      status: "fora_da_tabela" as const,
      motivo,
      teto_centavos,
      cobre_desde,
      planos: [],
    };
  }
  if (!veiculo) return fora("nao_coberto");
  if (
    veiculo.minimo != null &&
    e.ano_modelo != null &&
    e.ano_modelo < veiculo.minimo
  )
    return fora("ano_nao_coberto", null, veiculo.minimo);

  // R10–R16. Recalcular o teto evita inconsistência após edição de faixas.
  const faixas = t.faixas.filter((f) => f.categoria === veiculo.id);
  if (!faixas.length) return fora("sem_faixa");
  const teto = Math.max(...faixas.map((f) => f.fipe_ate_centavos));
  if (valor > teto) return fora("acima_do_teto", teto);
  const f = faixas.find(
    (f) => f.fipe_de_centavos <= valor && valor <= f.fipe_ate_centavos,
  );
  if (!f) return fora("sem_faixa");
  const disponiveis = c.planos
    .filter(
      (p) => p.regionais.includes(regional) && f.mensalidades[p.id] != null,
    )
    .sort((a, b) => a.ordem - b.ordem);
  if (!disponiveis.length) return erro("sem_plano_na_faixa");
  if (e.plano != null && !disponiveis.some((p) => p.id === e.plano))
    return erro("plano_indisponivel");
  const adesao = f.adesao_centavos ?? t.adesao_padrao_centavos;
  const part = f.participacao;
  const participacao =
    part.tipo === "fixa"
      ? { tipo: part.tipo, bps: null, valor_centavos: part.centavos }
      : {
          tipo: part.tipo,
          bps: part.bps,
          valor_centavos: arredondar(valor * part.bps, 10000),
        };

  // R18–R24. A composição regional determina as opções e os preços.
  const planos = [];
  for (const p of disponiveis) {
    const comp = p.composicao[regional];
    const servicos = comp.servicos.map((s) => {
      const nome = c.servicos.find((x) => x.id === s.servico)!.nome;
      return s.detalhe ? nome + " — " + s.detalhe : nome;
    });
    const pedidos = new Set(e.adicionais?.[p.id] ?? []);
    const adicionais = comp.adicionais.map((a) => {
      const item = c.adicionais.find((x) => x.id === a.adicional)!;
      return { ...a, nome: item.nome, marcado: pedidos.has(item.id) };
    });
    const marcados = adicionais.filter((a) => a.marcado);
    const ids = marcados.map((a) => a.adicional).sort();
    if (
      c.adicionais.some(
        (a) =>
          ids.includes(a.id) && a.conflita_com.some((id) => ids.includes(id)),
      )
    )
      return erro("adicionais_conflitantes");
    const extras = marcados.reduce((n, a) => n + a.preco_centavos, 0);
    const original = f.mensalidades[p.id];
    planos.push({
      plano: p.id,
      nome: p.nome,
      descricao: p.descricao,
      selecionado: e.plano === p.id,
      servicos,
      qtd_servicos: servicos.length,
      adicionais,
      adicionais_marcados: ids,
      adicionais_centavos: extras,
      cupom_pct: cupom,
      mensalidade_original_centavos: original,
      mensalidade_final_centavos: arredondar(
        (original + extras) * (100 - cupom),
        100,
      ),
      adesao_original_centavos: adesao,
      adesao_final_centavos: e.adesoes?.[p.id] ?? adesao,
    });
  }
  return {
    ...contexto,
    status: "ok" as const,
    faixa: [f.fipe_de_centavos, f.fipe_ate_centavos],
    participacao,
    cobra_rastreador: f.cobra_rastreador,
    adesao_original_centavos: adesao,
    adesao_final_centavos:
      planos.find((p) => p.selecionado)?.adesao_final_centavos ?? adesao,
    planos,
    valida_ate,
  };
}
