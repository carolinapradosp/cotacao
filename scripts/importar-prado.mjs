import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
const dados = JSON.parse(await readFile("data/dados.json", "utf8"));
delete dados.casos_de_conferencia;
if (
  dados.tabelas.flatMap((t) => t.faixas).length !== 298 ||
  Object.keys(dados.listas_de_veiculos).length !== 6
)
  throw Error("Revise o arquivo original da empresa.");
const banco = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const { error } = await banco.from("prado_catalogo").insert({ id: 1, dados });
if (error?.code === "23505")
  console.log("O catálogo já existe e foi preservado.");
else if (error) throw Error(error.message);
else console.log("Catálogo importado com 298 faixas.");
