import { z } from "zod";
import { perfil, banco } from "@/lib/servidor/banco";
import { configuracoes } from "@/lib/configuracoes";
import { editar, edicao } from "@/lib/servidor/editar";

function falha(erro: string, status: number) {
  return Response.json({ erro }, { status });
}
const negado = () =>
  falha("Acesso exclusivo de administradores. Verifique sua sessão.", 403);
const indisponivel = () =>
  falha("Verifique a conexão e a execução de 04-configuracoes.sql.", 503);
const conflito = () =>
  falha("O catálogo mudou em outra sessão. Recarregue antes de editar.", 409);
async function ler() {
  const { data, error } = await banco()
    .from("prado_catalogo")
    .select("dados,revisao")
    .eq("id", 1)
    .single();
  return error ? null : data;
}
function resposta(row: {
  dados: Parameters<typeof configuracoes>[0];
  revisao: number;
}) {
  return Response.json(
    { config: configuracoes(row.dados), revisao: row.revisao },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function GET() {
  if ((await perfil())?.papel !== "admin") return negado();
  const row = await ler();
  return row ? resposta(row) : indisponivel();
}
const corpo = z.object({ revisao: z.int().positive(), edicao });
export async function PATCH(req: Request) {
  if ((await perfil())?.papel !== "admin") return negado();
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return falha("Formato inválido.", 415);
  const pedido = corpo.safeParse(await req.json().catch(() => null));
  if (!pedido.success)
    return falha(
      "Confira nomes, datas, campos obrigatórios e valores. Selecione ao menos um serviço por plano.",
      400,
    );
  const row = await ler();
  if (!row) return indisponivel();
  if (row.revisao !== pedido.data.revisao) return conflito();
  try {
    editar(row.dados, pedido.data.edicao);
  } catch (e) {
    return falha(e instanceof Error ? e.message : "Confira a edição.", 400);
  }
  const revisao = row.revisao + 1;
  const { data, error } = await banco()
    .from("prado_catalogo")
    .update({ dados: row.dados, revisao })
    .eq("id", 1)
    .eq("revisao", row.revisao)
    .select("revisao")
    .maybeSingle();
  if (error) return indisponivel();
  if (!data) return conflito();
  return resposta({ dados: row.dados, revisao });
}
