"use client";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { KindAccessGrid } from "./kind-access-grid";

async function ComprasPermissoesPage() {
  const supabase = await createClient();
  const [{ data: cargos }, { data: acessos }] = await Promise.all([
    supabase.from("job_titles").select("id, name, active").eq("active", true).order("name"),
    supabase.from("purchasing_kind_access").select("job_title_id, kind"),
  ]);

  return (
    <div className="max-w-[1600px] space-y-6">
      <div>
        <Link href="/configuracoes" className="text-xs text-(--color-graphite-500) hover:text-(--color-red-600)">
          ← Configurações
        </Link>
        <h1 className="mt-1 text-lg font-medium text-(--color-graphite-900)">Solicitações ao Compras</h1>
        <p className="text-sm text-(--color-graphite-500)">
          O que cada função pode pedir ao Compras. Quem não pode pedir um tipo não vê esse tipo no formulário, e o
          sistema recusa o pedido. O Compras, a gerência geral e o administrador sempre podem tudo. Quem ainda não
          tem função cadastrada continua podendo Preço, Cadastro e Prazo.
        </p>
      </div>
      <KindAccessGrid cargos={cargos ?? []} acessos={acessos ?? []} />
    </div>
  );
}

import { TelaCliente as __TelaCliente } from "@/lib/tela-cliente";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function Tela(props: any) {
  return <__TelaCliente render={ComprasPermissoesPage} rota="/configuracoes/compras-permissoes">{props.children}</__TelaCliente>;
}
