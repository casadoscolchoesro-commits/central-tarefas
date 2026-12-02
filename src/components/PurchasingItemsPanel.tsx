"use client";

import { useState } from "react";
import { useRouter } from "@/lib/navegacao";
import { createClient } from "@/lib/supabase/client";
import { CurrencyInput } from "@/components/CurrencyInput";

// Solicitação de preço com vários produtos (01/12/2026): o Compras responde produto a produto.
export type PurchasingItem = {
  id: string;
  position: number;
  product_description: string;
  measure: string | null;
  brand: string | null;
  color_number: string | null;
  color_description: string | null;
  quantity: number;
  status: "pendente" | "respondido" | "indisponivel" | "fora_de_linha";
  response_cash_value: number | null;
  response_12x_value: number | null;
  response_18x_value: number | null;
  response_notes: string | null;
  responded_at: string | null;
};

const STATUS: Record<PurchasingItem["status"], [string, string]> = {
  pendente: ["Aguardando", "text-(--color-warning)"],
  respondido: ["Respondido", "text-(--color-success)"],
  indisponivel: ["Indisponível", "text-(--color-red-600)"],
  fora_de_linha: ["Fora de linha", "text-(--color-red-600)"],
};

const brl = (v: number | null) =>
  v == null ? "—" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function PurchasingItemsPanel({
  items,
  canRespond,
  requestOpen,
}: {
  items: PurchasingItem[];
  canRespond: boolean;
  requestOpen: boolean;
}) {
  const respondidos = items.filter((i) => i.status !== "pendente").length;
  return (
    <section className="rounded-lg border border-(--color-gray-200) bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-medium text-(--color-graphite-900)">Produtos ({items.length})</h2>
        <span className="text-xs text-(--color-graphite-500)">
          {respondidos} de {items.length} respondido{items.length > 1 ? "s" : ""}
        </span>
      </div>
      <div className="space-y-3">
        {items.map((it) => (
          <ItemRow key={it.id} item={it} canRespond={canRespond && requestOpen} />
        ))}
      </div>
    </section>
  );
}

function ItemRow({ item, canRespond }: { item: PurchasingItem; canRespond: boolean }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [situacao, setSituacao] = useState<"respondido" | "indisponivel" | "fora_de_linha">("respondido");
  const [cash, setCash] = useState<number>(Number(item.response_cash_value) || 0);
  const [v12, setV12] = useState<number>(Number(item.response_12x_value) || 0);
  const [v18, setV18] = useState<number>(Number(item.response_18x_value) || 0);
  const [notes, setNotes] = useState(item.response_notes ?? "");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [st, cor] = STATUS[item.status];

  async function salvar() {
    setErro(null);
    if (situacao === "respondido" && !cash && !v12 && !v18 && !notes.trim()) {
      setErro("Preencha ao menos um valor (à vista, 12x ou 18x) ou uma observação.");
      return;
    }
    if (enviando) return;
    setEnviando(true);
    const { error } = await createClient().rpc("respond_purchasing_item", {
      p_item_id: item.id,
      p_status: situacao,
      p_cash: situacao === "respondido" && cash ? cash : null,
      p_12x: situacao === "respondido" && v12 ? v12 : null,
      p_18x: situacao === "respondido" && v18 ? v18 : null,
      p_notes: notes.trim() || null,
    });
    setEnviando(false);
    if (error) {
      setErro(error.message || "Não foi possível salvar agora.");
      return;
    }
    setAberto(false);
    router.refresh();
  }

  const btn = (ativo: boolean) =>
    `rounded-md border px-3 py-1.5 text-xs font-medium ${
      ativo
        ? "border-(--color-red-600) bg-(--color-red-50) text-(--color-red-600)"
        : "border-(--color-gray-200) bg-white text-(--color-graphite-700) hover:bg-(--color-gray-50)"
    }`;

  return (
    <div className="rounded-md border border-(--color-gray-200) p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-(--color-graphite-900)">
            {item.position}. {item.product_description}
            {Number(item.quantity) !== 1 && <span className="text-(--color-graphite-500)"> · {Number(item.quantity)} un</span>}
          </p>
          <p className="text-xs text-(--color-graphite-500)">
            {[item.measure, item.brand, [item.color_number, item.color_description].filter(Boolean).join(" ")]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <span className={`text-xs font-medium ${cor}`}>{st}</span>
      </div>
      {item.status === "respondido" && (
        <p className="mt-2 text-sm text-emerald-700">
          À vista {brl(item.response_cash_value)} · 12x {brl(item.response_12x_value)} · 18x {brl(item.response_18x_value)}
        </p>
      )}
      {item.response_notes && <p className="mt-1 text-sm text-(--color-graphite-700)">{item.response_notes}</p>}
      {canRespond && !aberto && (
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="mt-2 rounded-md border border-(--color-gray-200) px-3 py-1.5 text-xs font-medium text-(--color-graphite-700) hover:border-(--color-red-600) hover:text-(--color-red-600)"
        >
          {item.status === "pendente" ? "Responder este produto" : "Corrigir resposta"}
        </button>
      )}
      {canRespond && aberto && (
        <div className="mt-3 space-y-3 border-t border-(--color-gray-200) pt-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn(situacao === "respondido")} onClick={() => setSituacao("respondido")}>
              Com preço
            </button>
            <button type="button" className={btn(situacao === "indisponivel")} onClick={() => setSituacao("indisponivel")}>
              Indisponível
            </button>
            <button type="button" className={btn(situacao === "fora_de_linha")} onClick={() => setSituacao("fora_de_linha")}>
              Fora de linha
            </button>
          </div>
          {situacao === "respondido" && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-(--color-graphite-700)">À vista</label>
                <CurrencyInput value={cash} onChange={setCash} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--color-graphite-700)">12x</label>
                <CurrencyInput value={v12} onChange={setV12} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--color-graphite-700)">18x</label>
                <CurrencyInput value={v18} onChange={setV18} />
              </div>
            </div>
          )}
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Observação (prazo de entrega, alternativa...)"
            className="w-full rounded-md border border-(--color-gray-200) px-3 py-2 text-sm outline-none focus:border-(--color-red-600)"
          />
          {erro && <p className="rounded-md bg-(--color-red-50) px-3 py-2 text-sm text-(--color-red-700)">{erro}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={salvar}
              disabled={enviando}
              className="rounded-md bg-(--color-red-600) px-4 py-2 text-sm font-medium text-white hover:bg-(--color-red-700) disabled:opacity-60"
            >
              {enviando ? "Salvando..." : "Salvar resposta"}
            </button>
            <button type="button" onClick={() => setAberto(false)} className="rounded-md px-3 py-2 text-sm text-(--color-graphite-500)">
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
