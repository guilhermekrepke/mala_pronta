"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LuArrowUpRight as ArrowUpRight, LuCircleAlert as CircleAlert, LuPlus as Plus } from "react-icons/lu";
import { AuthScreen } from "@/components/AuthScreen";
import { FinanceHeader } from "@/components/FinanceHeader";
import { useAuth } from "@/components/AuthProvider";
import {
  FinanceEntry,
  formatMoney,
  getFinanceEntries,
  kindLabel,
  statusLabel,
} from "@/lib/finance";

export default function FinanceDashboardPage() {
  const { client, user, loading: authLoading, error: authError } = useAuth();
  const [entries, setEntries] = useState<FinanceEntry[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading || !client || !user) return;
    let active = true;
    getFinanceEntries(client, user.id)
      .then((loadedEntries) => {
        if (!active) return;
        setEntries(loadedEntries);
        setError("");
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Não foi possível carregar os dados financeiros.");
      })
      .finally(() => {
        if (active) setLoadedUserId(user.id);
      });
    return () => {
      active = false;
    };
  }, [authLoading, client, user]);

  const loading = Boolean(user && loadedUserId !== user.id);

  const summary = useMemo(() => {
    const received = entries
      .filter((entry) => entry.kind === "income" && entry.status === "received")
      .reduce((sum, entry) => sum + BigInt(entry.amount_cents), BigInt(0));
    const paid = entries
      .filter((entry) => entry.kind === "expense" && entry.status === "paid")
      .reduce((sum, entry) => sum + BigInt(entry.amount_cents), BigInt(0));
    return {
      received,
      paid,
      recordedBalance: received - paid,
      pendingIncome: entries
        .filter((entry) => entry.kind === "income" && entry.status === "pending")
        .reduce((sum, entry) => sum + BigInt(entry.amount_cents), BigInt(0)),
      pendingExpenses: entries
        .filter((entry) => entry.kind === "expense" && entry.status === "pending")
        .reduce((sum, entry) => sum + BigInt(entry.amount_cents), BigInt(0)),
      reserved: entries
        .filter((entry) => entry.kind === "reserve" && entry.status === "active")
        .reduce((sum, entry) => sum + BigInt(entry.amount_cents), BigInt(0)),
    };
  }, [entries]);

  if (authLoading) {
    return <main className="grid min-h-screen place-items-center text-sm text-stone-400">Verificando sua conta...</main>;
  }
  if (!client) {
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <p className="max-w-lg text-center text-sm leading-6 text-stone-400">
          Configure o Supabase usando o arquivo <code>.env.example</code> para acessar o Meu Bolso.
        </p>
      </main>
    );
  }
  if (!user) return <AuthScreen client={client} initialError={authError} />;

  return (
    <main className="min-h-screen pb-16">
      <FinanceHeader active="dashboard" />
      <div className="mx-auto w-full max-w-6xl px-5 pt-8 sm:px-8">
        <section className="rounded-[28px] border border-[#292433] bg-[#0f0d15] p-6 sm:p-9">
          <p className="section-eyebrow">ORGANIZAÇÃO FINANCEIRA</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-5">
            <div>
              <h1 className="text-3xl tracking-tight sm:text-4xl">Meu Bolso</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-stone-400">
                Registre receitas, despesas e reservas em um espaço separado do seu checklist de viagens.
              </p>
            </div>
            <Link
              href="/bolso/movimentacoes"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#4de0ff] px-5 text-sm font-semibold text-[#08070c] hover:bg-[#a88bff]"
            >
              <Plus size={17} />
              Novo lançamento
            </Link>
          </div>
          <div className="mt-5 flex items-start gap-2 rounded-2xl border border-[#292433] bg-white/[0.03] p-3 text-xs leading-5 text-stone-400">
            <CircleAlert className="mt-0.5 shrink-0 text-[#ffad67]" size={15} />
            <p>
              Os valores mostram somente registros confirmados neste app; não representam seu saldo bancário real.
              O saldo registrado considera receitas recebidas menos despesas pagas. Reservas são exibidas à parte.
            </p>
          </div>
        </section>

        {error && <p role="alert" className="mt-5 rounded-2xl bg-rose-950/60 p-4 text-sm text-rose-200">{error}</p>}

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="h-32 animate-pulse rounded-3xl bg-white/5" />)}
          </div>
        ) : (
          <>
            <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Resumo financeiro">
              <SummaryCard label="Saldo registrado" value={formatMoney(summary.recordedBalance)} detail="Recebido menos pago" />
              <SummaryCard label="Receitas recebidas" value={formatMoney(summary.received)} detail={`${formatMoney(summary.pendingIncome)} ainda pendente`} />
              <SummaryCard label="Despesas pagas" value={formatMoney(summary.paid)} detail={`${formatMoney(summary.pendingExpenses)} ainda pendente`} />
              <SummaryCard label="Reservas virtuais" value={formatMoney(summary.reserved)} detail="Valores marcados como reservados" />
            </section>

            <section className="mt-9">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="section-eyebrow">ATIVIDADE RECENTE</p>
                  <h2 className="mt-1 text-2xl">Seus lançamentos</h2>
                </div>
                <Link href="/bolso/movimentacoes" className="inline-flex items-center gap-1 text-sm text-[#4de0ff] hover:text-[#a88bff]">
                  Ver todos <ArrowUpRight size={15} />
                </Link>
              </div>
              {entries.length === 0 ? (
                <div className="mt-4 rounded-[24px] border border-dashed border-[#292433] p-7 text-center">
                  <p className="text-sm text-stone-400">Ainda não há lançamentos financeiros.</p>
                  <Link href="/bolso/movimentacoes" className="mt-3 inline-flex min-h-10 items-center rounded-full bg-white/10 px-4 text-sm text-[#4de0ff]">
                    Fazer primeiro lançamento
                  </Link>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-[#292433] rounded-[24px] border border-[#292433] bg-[#0f0d15] px-4">
                  {entries.slice(0, 5).map((entry) => (
                    <EntryRow key={entry.id} entry={entry} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="rounded-[22px] border border-[#292433] bg-[#0f0d15] p-5">
      <p className="text-sm text-stone-400">{label}</p>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-stone-500">{detail}</p>
    </article>
  );
}

function EntryRow({ entry }: { entry: FinanceEntry }) {
  const amountColor = entry.kind === "income" ? "text-emerald-300" : entry.kind === "expense" ? "text-rose-300" : "text-[#ffad67]";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{entry.description}</p>
        <p className="mt-1 text-xs text-stone-500">
          {kindLabel(entry.kind)} · {statusLabel(entry.status)}{entry.recurring_rule_id ? " · Recorrente" : ""} · {new Date(`${entry.occurred_on}T12:00:00`).toLocaleDateString("pt-BR")}
        </p>
      </div>
      <p className={`font-semibold ${amountColor}`}>{formatMoney(entry.amount_cents)}</p>
    </div>
  );
}
