"use client";
import Configuracoes from "./admin/Configuracoes";
import Dashboard from "./Dashboard";
import type { Etapa } from "@/lib/funil";
import Funil from "./Funil";
import Historico from "./Historico";

import { sair } from "@/app/sessao";
import { useRef, useState } from "react";
import {
  Menu,
  X,
  LayoutDashboard,
  Settings,
  BookOpen,
  History,
  Columns3,
  FolderOpen,
  FilePlus2,
  ChevronRight,
  CalendarDays,
  ShieldCheck,
  PanelLeft,
  ArrowRight,
  Trash2,
} from "lucide-react";
import LogoPrado from "./LogoPrado";
import Negociacao, { type Dados } from "./Negociacao";

const secoes = [
  "Início",
  "Nova negociação",
  "Rascunhos",
  "Histórico",
  "Funil",
  "Configurações",
  "Guia rápido",
];
const icones = [
  LayoutDashboard,
  FilePlus2,
  FolderOpen,
  History,
  Columns3,
  Settings,
  BookOpen,
];

export default function PainelComercial({
  nome,
  admin,
}: {
  nome: string;
  admin: boolean;
}) {
  const [sujo, alterar] = useState(false);
  const [aba, abrir] = useState(0);
  const [recolhido, recolher] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const [rascunhos, salvar] = useState<Dados[]>([]);
  const [atual, editar] = useState<Dados | null>(null);
  const [versao, reiniciar] = useState(0);
  const [etapa, selecionar] = useState<Etapa | undefined>();
  const [iniciado, iniciar] = useState(false);
  function navegar(i: number, filtro?: Etapa) {
    if (aba === 5 && i !== 5 && sujo) {
      if (!confirm("Sair sem salvar alterações?")) return;
      alterar(false);
    }
    if (i === 1) iniciar(true);
    selecionar(filtro);
    menu.current?.close();
    abrir(i);
    window.scrollTo(0, 0);
  }
  function barra(compacta: boolean) {
    return (
      <div className="flex h-full flex-col overflow-y-auto bg-navy text-white">
        <div className="flex h-24 items-center justify-between px-6">
          {compacta ? (
            <ShieldCheck className="text-teal-300" />
          ) : (
            <LogoPrado largura={139} fundo="escuro" />
          )}
          <button
            aria-label="Fechar menu"
            className="p-2 lg:hidden"
            onClick={() => menu.current?.close()}
          >
            <X />
          </button>
        </div>
        <nav
          aria-label="Principal"
          className="mx-3 mt-5 flex flex-1 flex-col gap-2"
        >
          {!compacta && (
            <p className="mb-2 px-4 text-[11px] font-semibold tracking-[.16em] text-slate-400">
              COMERCIAL
            </p>
          )}
          {secoes.map((s, i) => {
            if (i === 5 && !admin) return null;
            const Icon = icones[i];
            return (
              <button
                key={s}
                aria-current={aba === i ? "page" : undefined}
                title={s}
                aria-label={s}
                onClick={() => navegar(i)}
                className={[
                  "flex min-h-12 items-center gap-3 rounded-lg px-4 text-sm font-medium",
                  i === 6 ? "mt-auto mb-6" : "",
                  aba === i
                    ? "bg-[#1b3b60] text-white"
                    : "text-slate-300 hover:bg-white/10",
                ].join(" ")}
              >
                <Icon size={20} className={aba === i ? "text-teal-300" : ""} />
                {!compacta && s}
                {!compacta && i === 2 && rascunhos.length > 0 && (
                  <span className="ml-auto">{rascunhos.length}</span>
                )}
              </button>
            );
          })}
        </nav>
        <form action={sair} className="border-t border-white/15 p-4">
          {!compacta && <p className="truncate text-sm">{nome}</p>}
          <button className="py-2 text-sm text-teal-200">Sair</button>
        </form>
      </div>
    );
  }
  return (
    <div className="flex min-h-dvh">
      <aside
        className={
          recolhido
            ? "sticky top-0 hidden h-dvh w-20 shrink-0 lg:block"
            : "sticky top-0 hidden h-dvh w-64 shrink-0 lg:block"
        }
      >
        {barra(recolhido)}
      </aside>
      <dialog
        ref={menu}
        aria-label="Navegação"
        onClick={(e) => {
          if (e.target === menu.current) menu.current?.close();
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[92vw] backdrop:bg-navy/50"
      >
        {barra(false)}
      </dialog>
      <div className="min-w-0 flex-1">
        <header className="flex h-[72px] items-center gap-3 border-b border-line bg-white px-4 text-sm sm:px-8">
          <button
            className="p-2 lg:hidden"
            aria-label="Abrir menu"
            onClick={() => menu.current?.showModal()}
          >
            <Menu />
          </button>
          <button
            className="hidden p-2 lg:block"
            aria-expanded={!recolhido}
            aria-label="Alternar menu"
            onClick={() => recolher(!recolhido)}
          >
            <PanelLeft size={19} />
          </button>
          <span className="hidden text-muted sm:block">Comercial</span>
          <ChevronRight className="hidden text-slate-400 sm:block" size={16} />
          <span className="hidden font-medium sm:block">{secoes[aba]}</span>
          <span className="sm:hidden">
            <LogoPrado largura={104} />
          </span>
          <span className="ml-auto hidden items-center gap-2 text-muted sm:flex">
            <CalendarDays size={17} />
            {new Intl.DateTimeFormat("pt-BR", {
              dateStyle: "long",
              timeZone: "America/Sao_Paulo",
            }).format(new Date())}
          </span>
        </header>
        <main
          className={
            aba === 4
              ? "mx-auto max-w-[1800px] px-4 py-7 sm:px-7"
              : "mx-auto max-w-6xl px-4 py-7 sm:px-10 sm:py-10"
          }
        >
          <h1 className="mb-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            {secoes[aba]}
          </h1>
          {aba === 0 && (
            <Dashboard
              nova={() => navegar(1)}
              funil={(filtro) => navegar(4, filtro)}
            />
          )}
          <div hidden={aba !== 1}>
            {iniciado && (
              <Negociacao
                key={versao}
                inicial={atual}
                guardar={(d) => {
                  salvar((lista) => [d, ...lista.filter((x) => x.id !== d.id)]);
                  editar(null);
                  reiniciar((v) => v + 1);
                  navegar(2);
                }}
              />
            )}
          </div>
          {aba === 2 && (
            <>
              <p className="mb-6 text-sm text-muted">
                Os rascunhos ficam na memória desta página. Recarregar ou fechar
                a aba apaga os dados.
              </p>
              {rascunhos.map((d) => (
                <div
                  key={d.id}
                  className="panel mb-3 flex flex-wrap items-center gap-4 p-5"
                >
                  <div className="min-w-0 flex-1 break-words">
                    <strong>{d.nome}</strong>
                    <p className="text-sm text-muted">
                      {d.placa || d.celular}{" "}
                      {d.simulacao?.resultado.status === "fora_da_tabela"
                        ? " · Fora da tabela"
                        : d.simulacao?.resultado.status === "ok"
                          ? " · " +
                            d.simulacao.resultado.planos.find(
                              (p) => p.selecionado,
                            )?.nome
                          : ""}
                    </p>
                  </div>
                  <button
                    className="secondary"
                    onClick={() => {
                      if (
                        !confirm(
                          "Substituir os dados do formulário por este rascunho?",
                        )
                      )
                        return;
                      editar(d);
                      reiniciar((v) => v + 1);
                      navegar(1);
                    }}
                  >
                    Continuar <ArrowRight size={16} />
                  </button>
                  <button
                    className="p-2 text-danger"
                    aria-label={"Excluir rascunho de " + d.nome}
                    onClick={() => {
                      if (confirm("Excluir este rascunho?"))
                        salvar((lista) => lista.filter((x) => x.id !== d.id));
                    }}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              {!rascunhos.length && (
                <div className="panel p-8">
                  <p className="mb-5">
                    Você ainda não guardou nenhum rascunho.
                  </p>
                  <button className="action" onClick={() => navegar(1)}>
                    Ir para o formulário
                  </button>
                </div>
              )}
            </>
          )}
          {aba === 3 && <Historico />}
          {aba === 4 && <Funil filtroInicial={etapa} />}
          {aba === 5 && admin && <Configuracoes alterar={alterar} />}
          {aba === 6 && (
            <section className="panel mt-6 space-y-5 p-7 leading-relaxed">
              <h2 className="text-xl font-semibold">
                Como preparar uma negociação
              </h2>
              <ol className="list-decimal space-y-3 pl-5">
                <li>
                  Use dados fictícios para testar o cadastro. Informe nome,
                  celular com DDD e e-mail.
                </li>
                <li>
                  Preencha a placa e os dados do veículo. Use o ano do modelo e
                  o estado onde o veículo circula.
                </li>
                <li>
                  Informe o valor FIPE em reais e confira os dados na revisão.
                </li>
                <li>
                  Selecione a base e a data para comparar planos. Escolha um
                  plano e guarde o rascunho nesta aba. Os rascunhos são apagados
                  ao recarregar a página.
                </li>
              </ol>
              <button className="action" onClick={() => navegar(1)}>
                Voltar ao formulário
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
