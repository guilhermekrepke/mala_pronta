"use client";

import Link from "next/link";
import { useState } from "react";
import { LuWallet as Wallet } from "react-icons/lu";
import { useAuth } from "@/components/AuthProvider";

export function FinanceHeader({ active }: { active: "dashboard" | "entries" }) {
  const { client, user } = useAuth();
  const [error, setError] = useState("");

  async function signOut() {
    if (!client) return;
    const { error: signOutError } = await client.auth.signOut();
    if (signOutError) setError(`Não foi possível sair da conta: ${signOutError.message}`);
  }

  return (
    <header className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/bolso" className="flex items-center gap-2.5" aria-label="Meu Bolso, início">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#121019] text-[#4de0ff]">
            <Wallet size={20} />
          </span>
          <span className="font-display text-lg">meu bolso</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/bolso"
            aria-current={active === "dashboard" ? "page" : undefined}
            className={`min-h-10 rounded-full px-3 py-2 text-sm ${active === "dashboard" ? "bg-white/10 text-[#4de0ff]" : "text-stone-400 hover:bg-white/5"}`}
          >
            Painel
          </Link>
          <Link
            href="/bolso/movimentacoes"
            aria-current={active === "entries" ? "page" : undefined}
            className={`min-h-10 rounded-full px-3 py-2 text-sm ${active === "entries" ? "bg-white/10 text-[#4de0ff]" : "text-stone-400 hover:bg-white/5"}`}
          >
            Lançamentos
          </Link>
          <Link href="/" className="min-h-10 rounded-full px-3 py-2 text-sm text-stone-400 hover:bg-white/5">
            Checklist
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="min-h-10 rounded-full px-3 py-2 text-sm text-stone-400 hover:bg-white/5"
          >
            Sair{user?.email ? <span className="hidden sm:inline"> · {user.email}</span> : ""}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
    </header>
  );
}
