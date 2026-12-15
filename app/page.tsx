import PainelComercial from "@/components/PainelComercial";
import LogoPrado from "@/components/LogoPrado";
import { perfil } from "@/lib/servidor/banco";
import { entrar } from "./sessao";
export const metadata = { title: "Área comercial" };
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const usuario = await perfil();
  if (usuario)
    return (
      <PainelComercial nome={usuario.nome} admin={usuario.papel === "admin"} />
    );
  const { erro } = await searchParams;
  const pronto = process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY;
  return (
    <main className="grid min-h-dvh place-items-center bg-navy p-5">
      <form
        action={entrar}
        className="panel w-full max-w-md space-y-6 p-8 text-sm font-medium"
      >
        <LogoPrado largura={150} />
        <h1 className="text-2xl font-bold">Área comercial</h1>
        {!pronto ? (
          <p role="alert">
            Conexão com o Supabase pendente. Configure o ambiente do servidor.
          </p>
        ) : (
          <>
            <label className="block">
              E-mail
              <input
                name="email"
                type="email"
                required
                autoComplete="username"
                className="field"
              />
            </label>
            <label className="block">
              Senha
              <input
                name="senha"
                type="password"
                required
                autoComplete="current-password"
                className="field"
              />
            </label>
            {erro && (
              <p role="alert" className="text-danger">
                {erro === "perfil"
                  ? "Perfil comercial não configurado."
                  : "Confira seu e-mail e senha."}
              </p>
            )}
            <button className="action w-full">Entrar</button>
          </>
        )}
      </form>
    </main>
  );
}
