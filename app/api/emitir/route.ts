import { z } from "zod";
import { isDeepStrictEqual } from "node:util";
import { banco, perfil, catalogo } from "@/lib/servidor/banco";
import { esquema } from "@/lib/servidor/entrada";
import { cotar } from "@/lib/cotacoes/motor";

const corpo = z.object({
  pedido: z.uuid(),
  entrada: esquema,
  previa: z.unknown(),
  cliente: z.object({
    nome: z.string().trim().min(1).max(180),
    celular: z.string().trim().min(10).max(24),
    email: z.email(),
  }),
  placa: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/),
});
function falha(erro: string, status = 400) {
  return Response.json({ erro }, { status });
}
export async function POST(req: Request) {
  const usuario = await perfil();
  if (!usuario) return falha("Sessão encerrada. Entre novamente.", 401);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return falha("Formato inválido.");
  const validado = corpo.safeParse(await req.json().catch(() => null));
  if (!validado.success)
    return falha("Revise os dados do cliente e do veículo.");
  const { pedido, entrada, cliente, placa, previa } = validado.data;
  try {
    const db = banco();
    const anterior = () =>
      db
        .from("prado_cotacoes")
        .select("numero,token")
        .eq("vendedor", usuario.id)
        .eq("pedido", pedido)
        .maybeSingle();
    const existente = await anterior();
    if (existente.data) return Response.json(existente.data);
    const resultado = cotar(entrada, await catalogo());
    if (resultado.status === "erro" || !isDeepStrictEqual(resultado, previa))
      return falha(
        "Os valores mudaram. Volte à revisão e compare os planos novamente.",
        409,
      );
    if (resultado.status === "ok" && !entrada.plano)
      return falha("Selecione um plano.");
    const retrato = {
      cliente,
      placa,
      entrada,
      resultado,
      vendedor: { nome: usuario.nome, whatsapp: usuario.whatsapp },
    };
    const { data, error } = await db
      .from("prado_cotacoes")
      .insert({
        pedido,
        vendedor: usuario.id,
        retrato,
        token: resultado.status === "ok" ? crypto.randomUUID() : null,
      })
      .select("numero,token")
      .single();
    if (error?.code === "23505") {
      const repetido = await anterior();
      if (repetido.data) return Response.json(repetido.data);
    }
    if (error || !data) throw Error();
    return Response.json(data);
  } catch {
    return falha("Emissão não confirmada. Tente novamente.", 503);
  }
}
