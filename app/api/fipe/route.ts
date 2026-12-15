import { perfil } from "@/lib/servidor/banco";
export async function GET(req: Request) {
  if (!(await perfil())) return Response.json(null, { status: 401 });
  const path = new URL(req.url).searchParams.get("path") ?? "";
  if (
    !/^(cars|motorcycles|trucks)\/brands(?:\/\d+\/models(?:\/\d+\/years(?:\/\d+-\d+)?)?)?$/.test(
      path,
    )
  )
    return Response.json(null, { status: 400 });
  try {
    const res = await fetch("https://fipe.parallelum.com.br/api/v2/" + path, {
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 3600 },
    });
    if (!res.ok)
      return Response.json(null, { status: res.status === 429 ? 429 : 502 });
    return Response.json(await res.json(), {
      headers: { "Cache-Control": "private, max-age=1800" },
    });
  } catch {
    return Response.json(null, { status: 503 });
  }
}
