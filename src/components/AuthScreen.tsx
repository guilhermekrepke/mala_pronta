"use client";

import { FormEvent, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { LuLuggage as Luggage } from "react-icons/lu";

function getAuthErrorMessage(error: { message: string; code?: string }) {
  switch (error.code) {
    case "over_email_send_rate_limit":
      return "Limite de envio de e-mails excedido. Aguarde alguns minutos antes de tentar novamente.";
    case "over_request_rate_limit":
      return "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.";
    case "email_address_invalid":
      return "Informe um endereço de e-mail válido.";
    case "weak_password":
      return "Use uma senha mais forte.";
    case "email_not_confirmed":
      return "Confirme seu e-mail antes de entrar.";
    case "invalid_credentials":
      return "E-mail ou senha incorretos.";
    case "user_already_exists":
      return "Já existe uma conta com este e-mail.";
    default:
      return error.message;
  }
}

export function AuthScreen({
  client,
  initialError,
  returnTo = "/",
}: {
  client: SupabaseClient;
  initialError: string;
  returnTo?: string;
}) {
  const [mode, setMode] = useState<"login" | "signup" | "recovery">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (mode === "recovery") {
        const { error: recoveryError } = await client.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/redefinir-senha`,
        });
        if (recoveryError) {
          setError(getAuthErrorMessage(recoveryError));
        } else {
          setMessage("Se houver uma conta com esse e-mail, você receberá um link para redefinir a senha.");
        }
        return;
      }

      const result = mode === "signup"
        ? await client.auth.signUp({
            email: email.trim(),
            password,
            options: { emailRedirectTo: new URL(returnTo, window.location.origin).toString() },
          })
        : await client.auth.signInWithPassword({ email: email.trim(), password });

      if (result.error) {
        setError(getAuthErrorMessage(result.error));
        return;
      }

      if (mode === "signup" && !result.data.session) {
        setMessage("Cadastro criado. Confira seu e-mail para confirmar a conta e depois entre.");
      } else if (mode === "signup") {
        setMessage("Conta criada com sucesso.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível acessar sua conta.");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: oauthError } = await client.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: new URL(returnTo, window.location.origin).toString() },
      });
      if (oauthError) {
        setError(getAuthErrorMessage(oauthError));
        setBusy(false);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível iniciar o acesso com Google.");
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-5 py-10">
      <section className="w-full max-w-md rounded-[28px] border border-[#292433] bg-[#0f0d15] p-6 shadow-2xl sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#121019] text-[#29CC81]">
            <Luggage size={23} />
          </span>
          <div>
            <p className="font-display text-lg text-[#f4f7f5]">mala pronta</p>
            <p className="text-sm text-stone-500">A mesma conta para Mala Pronta e Meu Bolso.</p>
          </div>
        </div>

        <h1 className="mt-8 text-2xl text-[#f4f7f5]">
          {mode === "login"
            ? "Entre na sua conta"
            : mode === "signup"
              ? "Crie sua conta"
              : "Recupere sua senha"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-stone-500">
          {mode === "login"
            ? "Acesse suas listas de viagem salvas na nuvem."
            : mode === "signup"
              ? "Cadastre-se para guardar suas listas e acessá-las em outros aparelhos."
              : "Informe seu e-mail e enviaremos um link para criar uma nova senha."}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="field-label">
            E-mail
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="text-field"
              placeholder="voce@exemplo.com"
            />
          </label>
          {mode !== "recovery" && (
            <label className="field-label">
              Senha
              <input
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={6}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="text-field"
                placeholder="Pelo menos 6 caracteres"
              />
            </label>
          )}

          {error && <p role="alert" className="rounded-xl bg-rose-950/60 px-3 py-2 text-sm text-rose-200">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-emerald-950/60 px-3 py-2 text-sm text-emerald-200">{message}</p>}

          <button
            type="submit"
            disabled={busy}
            className="font-display min-h-12 w-full rounded-full bg-[#29CC81] px-5 text-sm text-[#03180B] transition hover:bg-[#ff75a9] disabled:opacity-60"
          >
            {busy
              ? "Aguarde..."
              : mode === "login"
                ? "Entrar"
                : mode === "signup"
                  ? "Criar conta"
                  : "Enviar link de recuperação"}
          </button>
        </form>

        {mode === "login" && (
          <>
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={busy}
              className="mt-3 min-h-11 w-full rounded-full border border-[#292433] px-4 text-sm font-semibold text-[#f4f7f5] hover:bg-white/5 disabled:opacity-60"
            >
              Continuar com Google
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("recovery");
                setError("");
                setMessage("");
              }}
              className="mt-4 block w-full text-center text-sm text-stone-500 hover:text-[#29CC81]"
            >
              Esqueci minha senha
            </button>
          </>
        )}

        {mode !== "recovery" && (
          <p className="mt-5 text-center text-sm text-stone-500">
            {mode === "signup" ? "Já tem uma conta?" : "Ainda não tem conta?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode((current) => current === "signup" ? "login" : "signup");
                setError("");
                setMessage("");
              }}
              className="font-semibold text-[#29CC81] hover:text-[#ff75a9]"
            >
              {mode === "signup" ? "Entre" : "Cadastre-se"}
            </button>
          </p>
        )}
        {mode === "recovery" && (
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
              setMessage("");
            }}
            className="mt-3 block w-full text-center text-sm font-semibold text-[#29CC81] hover:text-[#ff75a9]"
          >
            Voltar para entrar
          </button>
        )}
      </section>
    </main>
  );
}
