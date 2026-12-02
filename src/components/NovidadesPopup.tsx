"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Novidades do sistema (02/12/2026): as mesmas do WG Hub (Administração → Novidades).
// Aqui aparecem as gerais e as do módulo Cancelamentos que a pessoa ainda não leu.
type Novidade = { id: string; titulo: string; texto: string; em: string; modulo: string; status: string; lida: boolean };

export function NovidadesPopup() {
  const [lista, setLista] = useState<Novidade[]>([]);

  useEffect(() => {
    let vivo = true;
    createClient()
      .schema("public")
      .rpc("novidades")
      .then(({ data }) => {
        if (!vivo || !Array.isArray(data)) return;
        setLista(
          (data as Novidade[])
            .filter((n) => n.status === "publicado" && !n.lida && (n.modulo === "geral" || n.modulo === "cancelamentos"))
            .slice(0, 5)
        );
      });
    return () => {
      vivo = false;
    };
  }, []);

  if (!lista.length) return null;

  function fechar() {
    const ids = lista.map((n) => n.id);
    setLista([]);
    createClient().schema("public").rpc("marcar_novidades_lidas", { p_ids: ids }).then(() => {});
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div className="max-h-[85vh] w-full max-w-lg overflow-auto rounded-xl bg-white p-5 shadow-xl">
        <h2 className="mb-3 text-base font-semibold text-(--color-graphite-900)">✨ O que mudou no sistema</h2>
        <div className="space-y-3">
          {lista.map((n) => (
            <div key={n.id} className="border-b border-(--color-gray-200) pb-3 last:border-0">
              <p className="text-sm font-semibold text-(--color-graphite-900)">{n.titulo}</p>
              <p className="text-[11px] text-(--color-graphite-500)">
                {new Date(n.em).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
              </p>
              <p className="mt-1 text-sm text-(--color-graphite-700)" style={{ whiteSpace: "pre-line" }}>
                {n.texto}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={fechar}
            className="rounded-md bg-(--color-red-600) px-4 py-2 text-sm font-medium text-white hover:bg-(--color-red-700)"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
