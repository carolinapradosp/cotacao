"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { banco } from "@/lib/servidor/banco";
export async function entrar(form: FormData) {
  const db = banco();
  const { data, error } = await db.auth.signInWithPassword({
    email: String(form.get("email")).trim(),
    password: String(form.get("senha")),
  });
  if (error || !data.session) redirect("/?erro=login");
  const { data: usuario } = await banco()
    .from("prado_perfis")
    .select("id")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!usuario) redirect("/?erro=perfil");
  (await cookies()).set("prado_sessao", data.session.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: data.session.expires_in,
  });
  redirect("/");
}
export async function sair() {
  const jar = await cookies();
  const token = jar.get("prado_sessao")?.value;
  jar.delete("prado_sessao");
  if (token) await banco().auth.admin.signOut(token, "local");
  redirect("/");
}
