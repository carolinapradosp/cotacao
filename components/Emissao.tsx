import { useRef, useState } from "react";
import type { Entrada } from "@/lib/cotacoes/tipos";
import type { Simulacao } from "./Planos";
import type { Dados } from "./Negociacao";

export default function Emissao({
  dados,
  entrada,
  previa,
}: {
  dados: Dados;
  entrada: Entrada;
  previa: Simulacao["resultado"];
}) {
  const pedido = useRef("");
  const [envio, enviar] = useState(false);
  const [erro, avisar] = useState("");
  const [emitida, confirmar] = useState<{
    numero: number;
    token: string | null;
  } | null>(null);
  const [copiado, copiar] = useState(false);
  async function emitir() {
    if (envio) return;
    enviar(true);
    avisar("");
    try {
      if (!pedido.current) pedido.current = crypto.randomUUID();
      const { nome, email, celular, placa } = dados;
      const resposta = await fetch("/api/emitir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pedido: pedido.current,
          entrada,
          previa,
          cliente: { nome, email, celular },
          placa,
        }),
      });
      const valor = await resposta.json();
      if (!resposta.ok) avisar(valor.erro);
      else confirmar(valor);
    } catch {
      avisar("Verifique a conexão e tente novamente.");
    } finally {
      enviar(false);
    }
  }
  if (!emitida)
    return (
      <div className="space-y-2 text-right">
        <button className="action" disabled={envio} onClick={emitir}>
          {envio
            ? "Gravando…"
            : previa.status === "ok"
              ? "Gerar proposta"
              : "Registrar fora da tabela"}
        </button>
        {erro && (
          <p role="alert" className="text-danger">
            {erro}
          </p>
        )}
      </div>
    );
  const url = emitida.token
    ? window.location.origin + "/proposta/" + emitida.token
    : "";
  const celular = dados.celular.replace(/\D/g, "");
  const numero = celular.length === 11 ? "55" + celular : celular;
  return (
    <section className="panel space-y-4 p-5">
      <p role="status" className="font-semibold text-success">
        Cotação nº {String(emitida.numero).padStart(6, "0")} registrada
        {!url
          ? " sem planos."
          : ". Alterações posteriores exigem nova emissão."}
      </p>
      {url && (
        <>
          <input
            aria-label="Link público"
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className="field"
          />
          <div className="flex flex-wrap gap-3">
            <a className="action" href={url} target="_blank" rel="noreferrer">
              Abrir proposta
            </a>
            <button
              className="secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  copiar(true);
                } catch {
                  avisar("Selecione o link acima e copie manualmente.");
                }
              }}
            >
              {copiado ? "Link copiado" : "Copiar link"}
            </button>
            <a
              className="secondary"
              target="_blank"
              rel="noreferrer"
              href={
                "https://wa.me/" +
                numero +
                "?text=" +
                encodeURIComponent(
                  "Olá! Confira sua proposta da Prado Seguros em " + url,
                )
              }
            >
              Compartilhar no WhatsApp
            </a>
          </div>
          {erro && <p>{erro}</p>}
          {["localhost", "127.0.0.1"].includes(location.hostname) && (
            <p>
              Para abrir em outro dispositivo, use o endereço publicado da
              aplicação.
            </p>
          )}
        </>
      )}
    </section>
  );
}
