import type { Catalogo } from "./cotacoes/tipos";
export const ufs =
  "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(
    " ",
  );
export type Config = Pick<
  Catalogo,
  | "regionais"
  | "bases"
  | "servicos"
  | "adicionais"
  | "planos"
  | "tabelas"
  | "categorias"
>;
export function configuracoes(c: Catalogo): Config {
  const {
    regionais,
    bases,
    servicos,
    adicionais,
    planos,
    tabelas,
    categorias,
  } = c;
  return {
    regionais,
    bases,
    servicos,
    adicionais,
    planos,
    tabelas,
    categorias,
  };
}
export function centavos(texto: string) {
  const valor = texto.trim();
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(valor))
    throw Error("Use o formato brasileiro, por exemplo 249,99.");
  const [reais, fracao = ""] = valor.replaceAll(".", "").split(",");
  return Number(reais + fracao.padEnd(2, "0"));
}
