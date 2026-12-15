import { useEffect, useState } from "react";
import { Search } from "lucide-react";
type Item = { code: string; name: string };
type Veiculo = { marca: string; modelo: string; ano: string; fipe: string };
export default function ConsultaFipe({
  tipo,
  aplicar,
}: {
  tipo: string;
  aplicar: (v: Veiculo) => void;
}) {
  const [aberto, abrir] = useState(false);
  const [escolhas, set] = useState<string[]>([]);
  const [listas, listar] = useState<Item[][]>([]);
  const [estado, avisar] = useState("");
  const raiz =
    tipo === "Moto" ? "motorcycles" : tipo === "Caminhão" ? "trucks" : "cars";
  const [marca, modelo, ano] = escolhas;
  const caminho =
    raiz +
    "/brands" +
    (marca ? "/" + marca + "/models" : "") +
    (modelo ? "/" + modelo + "/years" : "") +
    (ano ? "/" + ano : "");
  const [resultado, mostrar] = useState<Veiculo | null>(null);
  useEffect(() => {
    if (!aberto) return;
    const controller = new AbortController();
    async function consultar() {
      try {
        const res = await fetch(
          "/api/fipe?path=" + encodeURIComponent(caminho),
          { signal: controller.signal },
        );
        if (!res.ok) throw Error();
        const json = await res.json();
        if (controller.signal.aborted) return;
        if (!ano) {
          if (!Array.isArray(json) || !json.length) throw Error();
          listar((prev) => [...prev.slice(0, escolhas.length), json]);
        } else {
          const preco = String(json.price).replace(/[^0-9.,]/g, "");
          if (!json.brand || !json.model || !json.modelYear || !preco)
            throw Error();
          mostrar({
            marca: json.brand,
            modelo: json.model,
            ano: json.modelYear === 32000 ? "" : String(json.modelYear),
            fipe: preco,
          });
        }
        avisar("");
      } catch {
        if (!controller.signal.aborted)
          avisar(
            "Consulta indisponível. Tente novamente ou preencha os campos manualmente.",
          );
      }
    }
    consultar();
    return () => controller.abort();
  }, [aberto, caminho, ano, escolhas]);
  function mudar(valores: string[]) {
    set(valores);
    listar(listas.slice(0, valores.length));
    mostrar(null);
    avisar("Consultando a FIPE…");
  }
  return (
    <div className="min-w-0 rounded-xl bg-blue-50 p-4 sm:col-span-2">
      <button
        type="button"
        aria-expanded={aberto}
        className="flex items-center gap-2 text-primary"
        onClick={() => {
          mudar([]);
          abrir(!aberto);
        }}
      >
        <Search size={17} />
        {aberto ? "Fechar consulta" : "Consultar FIPE"}
      </button>
      {aberto && (
        <div className="mt-3 grid min-w-0 gap-3">
          {listas.map((itens, i) => (
            <label className="min-w-0" key={i}>
              {["Marca FIPE", "Modelo FIPE", "Ano e combustível"][i]}
              <select
                className="field"
                value={escolhas[i] ?? ""}
                onChange={(e) =>
                  mudar([...escolhas.slice(0, i), e.target.value])
                }
              >
                <option value="" disabled>
                  Selecione
                </option>
                {itens.map((x) => (
                  <option key={x.code} value={x.code}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <p role="status">{estado}</p>
          {resultado && (
            <button
              type="button"
              className="action"
              onClick={() => {
                aplicar(resultado);
                abrir(false);
              }}
            >
              Usar valor de R$ {resultado.fipe}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
