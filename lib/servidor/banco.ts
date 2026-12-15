import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Catalogo } from "@/lib/cotacoes/tipos";

export function banco() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: (url, opts) => fetch(url, { ...opts, cache: "no-store" }),
      },
    },
  );
}
export async function perfil() {
  const token = (await cookies()).get("prado_sessao")?.value;
  if (!token) return null;
  const db = banco();
  const {
    data: { user },
    error,
  } = await db.auth.getUser(token);
  if (error || !user) return null;
  const { data } = await db
    .from("prado_perfis")
    .select("id,nome,whatsapp,papel")
    .eq("id", user.id)
    .maybeSingle();
  return data as {
    id: string;
    nome: string;
    whatsapp: string;
    papel: string;
  } | null;
}
export async function catalogo(): Promise<Catalogo> {
  const { data, error } = await banco()
    .from("prado_catalogo")
    .select("dados")
    .eq("id", 1)
    .single();
  if (error || !data) throw Error("Catálogo indisponível");
  return data.dados;
}
