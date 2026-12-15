import { readFile } from "node:fs/promises";
import { z } from "zod";
import { cotar } from "@/lib/cotacoes/motor";
import type { Catalogo } from "@/lib/cotacoes/tipos";

const texto = z.string().trim().min(1).max(240);
const valor = z.int().nonnegative().max(100_000_000_000);
const esquema = z.object({
  data: z.iso.date(),
  base: texto,
  uf: z.string().trim().length(2).nullish(),
  tipo: z.enum(["carro", "moto", "caminhao"]),
  marca: texto,
  modelo: texto,
  ano_modelo: z.int().min(1000).max(2999),
  valor_fipe_centavos: valor,
  plano: texto.nullish(),
  cupom_pct: z.number().nullish(),
  adicionais: z.record(texto, z.array(texto).max(100)).optional(),
  adesoes: z.record(texto, valor).optional(),
});
let cache: Catalogo | undefined;
async function catalogo(): Promise<Catalogo> {
  if (!cache)
    cache = JSON.parse(
      await readFile(process.cwd() + "/data/dados.json", "utf8"),
    ) as Catalogo;
  return cache;
}
function falha(codigo: string, status: number) {
  return Response.json({ status: "erro", codigo }, { status });
}
// Até integrar Supabase Auth, mantenha o catálogo restrito ao desenvolvimento local.
export async function GET() {
  if (process.env.NODE_ENV !== "development")
    return falha("acesso_restrito", 403);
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
  if (process.env.NODE_ENV !== "development")
    return falha("acesso_restrito", 403);
  const entrada = esquema.safeParse(await req.json().catch(() => null));
  if (!entrada.success) return falha("entrada_invalida", 400);
  try {
    return Response.json(cotar(entrada.data, await catalogo()));
  } catch {
    return falha("sem_catalogo", 503);
  }
}
