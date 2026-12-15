import { z } from "zod";
import { banco, perfil } from "@/lib/servidor/banco";
import { etapas, type Negocio } from "@/lib/funil";

function falha(erro: string, status: number) {
  return Response.json({ erro }, { status });
}
const formulario = z
  .object({ id: z.uuid(), anterior: z.enum(etapas), etapa: z.enum(etapas) })
  .strict();
const sessao = () => falha("Sessão encerrada. Entre novamente.", 401);
const conflito = () =>
  falha("O registro mudou ou não está disponível. Atualize o funil.", 409);
export async function GET() {
  const usuario = await perfil();
  if (!usuario) return sessao();
  const db = banco();
  const itens: Negocio[] = [];
  const tamanho = 300;
  for (let inicio = 0; ; inicio += tamanho) {
    let consulta = db
      .from("prado_funil")
      .select(
        "id,etapa,criada_em,numero,token,cliente,placa,marca,modelo,responsavel,motivo,plano,mensalidade",
      )
      .order("numero", { ascending: false })
      .range(inicio, inicio + tamanho - 1);
    if (usuario.papel !== "admin")
      consulta = consulta.eq("vendedor", usuario.id);
    const { data, error } = await consulta;
    if (error)
      return falha(
        "Não foi possível carregar o funil. Confira a migração 03-funil.sql.",
        503,
      );
    itens.push(...data);
    if (data.length < tamanho) break;
  }
  return Response.json(
    { itens, equipe: usuario.papel === "admin" },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function PATCH(req: Request) {
  const usuario = await perfil();
  if (!usuario) return sessao();
  const valor = formulario.safeParse(await req.json().catch(() => null));
  if (!valor.success) return falha("Etapa inválida.", 400);
  const { id, etapa, anterior } = valor.data;
  const db = banco();
  if (etapa === "venda") {
    let busca = db.from("prado_funil").select("token").eq("id", id);
    if (usuario.papel !== "admin") busca = busca.eq("vendedor", usuario.id);
    const { data, error } = await busca.maybeSingle();
    if (error) return falha("Não foi possível verificar a proposta.", 503);
    if (!data) return conflito();
    if (!data.token)
      return falha("Não há plano disponível para concluir a venda.", 422);
  }
  let consulta = db
    .from("prado_negociacoes")
    .update({ etapa })
    .eq("id", id)
    .eq("etapa", anterior);
  if (usuario.papel !== "admin") consulta = consulta.eq("vendedor", usuario.id);
  const { data, error } = await consulta.select("id,etapa").maybeSingle();
  if (error)
    return falha(
      "Não foi possível gravar a etapa. Confira a migração do funil.",
      503,
    );
  if (!data) return conflito();
  return Response.json(data);
}
