"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { client, loading, recoveryMode } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password !== confirmation) {
      setError("As senhas não correspondem.");
      return;
    }
    if (!client || !recoveryMode) {
      setError("O link de recuperação expirou ou já foi usado. Solicite um novo link.");
      return;
    }

    setBusy(true);
    try {
      const { error: updateError } = await client.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setSuccess(true);
      window.setTimeout(() => router.replace("/"), 1500);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível atualizar sua senha.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-5 py-10">
      <section className="w-full max-w-md rounded-[28px] border border-[#292433] bg-[#0f0d15] p-6 shadow-2xl sm:p-8">
        <p className="section-eyebrow">SEGURANÇA DA CONTA</p>
        <h1 className="mt-2 text-2xl text-[#f4f7f5]">Criar nova senha</h1>
        {loading ? (
          <p className="mt-4 text-sm text-stone-400">Validando o link de recuperação...</p>
        ) : success ? (
          <p role="status" className="mt-4 text-sm text-emerald-300">
            Senha atualizada. Redirecionando para o início...
          </p>
        ) : !recoveryMode ? (
          <>
            <p role="alert" className="mt-4 text-sm leading-6 text-rose-200">
              Esse link não é válido ou expirou. Solicite outro pela tela de login.
            </p>
            <Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[#29CC81] px-5 text-sm font-semibold text-[#03180B]">
              Voltar para entrar
            </Link>
          </>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="field-label">
              Nova senha
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="text-field"
                placeholder="Pelo menos 6 caracteres"
              />
            </label>
            <label className="field-label">
              Confirme a nova senha
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                className="text-field"
                placeholder="Digite novamente"
              />
            </label>
            {error && <p role="alert" className="rounded-xl bg-rose-950/60 px-3 py-2 text-sm text-rose-200">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="font-display min-h-12 w-full rounded-full bg-[#29CC81] px-5 text-sm text-[#03180B] hover:bg-[#ff75a9] disabled:opacity-60"
            >
              {busy ? "Salvando..." : "Salvar nova senha"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
