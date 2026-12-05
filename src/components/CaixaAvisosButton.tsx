"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Caixa única de avisos (04/12/2026): o mesmo conteúdo do sino do WG Hub.
// Tarefas = o que espera a pessoa em todos os módulos (sem o que está com outra pessoa).
// Avisos = o que aconteceu (mensagens do SAC); abrir marca como lido.
type Tarefa = { chave: string; titulo: string; sub?: string; url?: string | null; pagina?: string | null; atrasado?: boolean; modulo?: string };
type Aviso = { id: string; chave: string; titulo: string; texto: string; url: string; em: string };

function destino(t: { url?: string | null; pagina?: string | null }) {
  if (t.url) return t.url;
  if (t.pagina) return "/#/" + t.pagina;
  return "/#/inicio";
}

export function CaixaAvisosButton() {
  const [aberto, setAberto] = useState(false);
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [totalAvisos, setTotalAvisos] = useState(0);
  const caixa = useRef<HTMLDivElement>(null);

  async function carregar() {
    const { data } = await createClient().schema("public").rpc("caixa_avisos", { p_com_tarefas: true });
    if (!data) return;
    setTarefas((data.tarefas ?? []) as Tarefa[]);
    setAvisos((data.avisos ?? []) as Aviso[]);
    setTotalAvisos(Number(data.avisos_total ?? (data.avisos ?? []).length));
  }
  useEffect(() => {
    carregar();
    const t = setInterval(() => { if (!document.hidden) carregar(); }, 60000);
    const fora = (e: MouseEvent) => { if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false); };
    document.addEventListener("mousedown", fora);
    return () => { clearInterval(t); document.removeEventListener("mousedown", fora); };
  }, []);

  async function lido(ids: string[] | null) {
    await createClient().schema("public").rpc("caixa_aviso_lido", { p_ids: ids });
    if (ids) { setAvisos((l) => l.filter((a) => !ids.includes(a.id))); setTotalAvisos((n) => Math.max(0, n - ids.length)); }
    else { setAvisos([]); setTotalAvisos(0); }
  }

  const total = tarefas.length + totalAvisos;
  return (
    <div className="relative" ref={caixa}>
      <button
        onClick={() => { setAberto(!aberto); if (!aberto) carregar(); }}
        title="Tarefas e avisos (todos os módulos)"
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-(--color-gray-200) bg-white text-(--color-graphite-700) hover:bg-(--color-gray-50)"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>
        {total > 0 && (
          <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#7b1a2c] px-1 text-center text-[10px] font-semibold leading-[18px] text-white">{total > 99 ? "99+" : total}</span>
        )}
      </button>
      {aberto && (
        <div className="absolute right-0 z-30 mt-2 w-96 max-w-[92vw] rounded-lg border border-(--color-gray-200) bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-(--color-gray-100) px-4 py-2.5">
            <p className="text-sm font-medium text-(--color-graphite-900)">Para mim ({tarefas.length})</p>
            <a href="/#/inicio" className="text-xs text-(--color-graphite-500) underline">abrir a Central</a>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {tarefas.length === 0 && <p className="px-4 py-3 text-sm text-(--color-graphite-500)">Nada esperando por você.</p>}
            {tarefas.slice(0, 40).map((t) => (
              <a key={t.chave} href={destino(t)} className={"block border-b border-(--color-gray-100) px-4 py-2 text-sm hover:bg-(--color-gray-50) " + (t.atrasado ? "border-l-4 border-l-[#b3261e]" : "")}>
                <span className="font-medium text-(--color-graphite-900)">{t.titulo}</span>
                {t.sub && <span className="block text-xs text-(--color-graphite-500)">{t.sub}</span>}
              </a>
            ))}
          </div>
          {avisos.length > 0 && (
            <>
              <div className="flex items-center justify-between border-y border-(--color-gray-100) bg-(--color-gray-50) px-4 py-2">
                <p className="text-sm font-medium text-(--color-graphite-900)">Avisos ({totalAvisos})</p>
                <button onClick={() => lido(null)} className="text-xs text-(--color-graphite-500) underline">marcar todos como lidos</button>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {avisos.map((a) => (
                  <a key={a.id} href={a.url} target={a.url.startsWith("/sac/") ? "_blank" : undefined} rel="noopener"
                     onClick={() => { lido([a.id]); }}
                     className="block border-b border-(--color-gray-100) px-4 py-2 text-sm hover:bg-(--color-gray-50)">
                    <span className="font-medium text-(--color-graphite-900)">{a.titulo}</span>
                    <span className="block text-xs text-(--color-graphite-500)">{a.texto}</span>
                  </a>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
