import { catalogo, perfil } from "@/lib/servidor/banco";
import { esquema } from "@/lib/servidor/entrada";
import { cotar } from "@/lib/cotacoes/motor";
function falha(codigo: string, status: number) {
  return Response.json({ status: "erro", codigo }, { status });
}

export async function GET() {
  if (!(await perfil())) return falha("acesso_restrito", 403);
  try {
    const { bases } = await catalogo();
    return Response.json({
      bases: bases.map(({ id, nome }) => ({ id, nome })),
      hoje: new Intl.DateTimeFormat("sv-SE", {
        timeZone: "America/Sao_Paulo",
      }).format(new Date()),
    });
  } catch {
    return falha("sem_catalogo", 503);
  }
}
export async function POST(req: Request) {
  if (!(await perfil())) return falha("acesso_restrito", 403);
  const entrada = esquema.safeParse(await req.json().catch(() => null));
  if (!entrada.success) return falha("entrada_invalida", 400);
  try {
    return Response.json(cotar(entrada.data, await catalogo()));
  } catch {
    return falha("sem_catalogo", 503);
  }
}
