"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const KINDS: { value: string; label: string; nota?: string }[] = [
  { value: "preco_custo", label: "Preço de produto" },
  { value: "cadastro", label: "Cadastro de produto" },
  { value: "prazo_encomenda", label: "Prazo de encomenda" },
  { value: "compra", label: "Compra de produto/peça", nota: "pelo protocolo do SAC" },
  { value: "desconto_fabricante", label: "Desconto do fabricante", nota: "pelo protocolo do SAC" },
];

export function KindAccessGrid({
  cargos,
  acessos,
}: {
  cargos: { id: string; name: string }[];
  acessos: { job_title_id: string; kind: string }[];
}) {
  const [marcado, setMarcado] = useState<Set<string>>(() => new Set(acessos.map((a) => `${a.job_title_id}|${a.kind}`)));
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function trocar(cargo: string, kind: string) {
    const chave = `${cargo}|${kind}`;
    if (ocupado) return;
    const liga = !marcado.has(chave);
    setErro(null);
    setOcupado(chave);
    const { error } = await createClient().rpc("set_purchasing_kind_access", {
      p_job_title_id: cargo,
      p_kind: kind,
      p_allowed: liga,
    });
    setOcupado(null);
    if (error) {
      setErro(error.message || "Não foi possível salvar agora.");
      return;
    }
    setMarcado((prev) => {
      const n = new Set(prev);
      if (liga) n.add(chave);
      else n.delete(chave);
      return n;
    });
  }

  return (
    <div className="space-y-3">
      {erro && <p className="rounded-md bg-(--color-red-50) px-3 py-2 text-sm text-(--color-red-700)">{erro}</p>}
      <div className="overflow-x-auto rounded-lg border border-(--color-gray-200) bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-(--color-gray-200) text-left text-xs text-(--color-graphite-500)">
              <th className="px-4 py-3 font-medium">Função</th>
              {KINDS.map((k) => (
                <th key={k.value} className="px-3 py-3 text-center font-medium">
                  {k.label}
                  {k.nota && <span className="block text-[10px] font-normal">{k.nota}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cargos.map((c) => (
              <tr key={c.id} className="border-b border-(--color-gray-100) last:border-0">
                <td className="px-4 py-2 text-(--color-graphite-900)">{c.name}</td>
                {KINDS.map((k) => {
                  const chave = `${c.id}|${k.value}`;
                  return (
                    <td key={k.value} className="px-3 py-2 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${c.name}: ${k.label}`}
                        checked={marcado.has(chave)}
                        disabled={ocupado === chave}
                        onChange={() => trocar(c.id, k.value)}
                        className="h-4 w-4 accent-(--color-red-600)"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-(--color-graphite-500)">Cada mudança é salva na hora e fica registrada na auditoria.</p>
    </div>
  );
}
