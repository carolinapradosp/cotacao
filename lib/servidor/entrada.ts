import { z } from "zod";
const texto = z.string().trim().min(1).max(240);
const valor = z.int().nonnegative().max(100_000_000_000);
export const esquema = z.object({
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
