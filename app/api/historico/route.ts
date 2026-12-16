import { perfil, banco } from "@/lib/servidor/banco";
export async function GET() {
  const usuario = await perfil();
  if (!usuario) return Response.json(null, { status: 401 });
  const { data, error } = await banco()
    .from("prado_cotacoes")
    .select("numero,token,criada_em,retrato")
    .eq("vendedor", usuario.id)
    .order("numero", { ascending: false })
    .limit(50);
  if (error) return Response.json(null, { status: 503 });
  return Response.json(
    data.map(({ numero, token, criada_em, retrato }) => ({
      numero,
      token,
      criada_em,
      nome: retrato.cliente.nome,
      placa: retrato.placa,
      modelo: retrato.entrada.modelo,
      motivo: retrato.resultado.motivo,
    })),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
