"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AuthScreen } from "@/components/AuthScreen";
import { useAuth } from "@/components/AuthProvider";
import { acceptTripShareLink, previewTripShareLink, TripSharePreview } from "@/lib/trip-sharing";

export default function AcceptTripSharePage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center text-sm text-stone-400">Carregando convite...</main>}>
      <AcceptTripShareContent />
    </Suspense>
  );
}

function AcceptTripShareContent() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const { client, user, loading: authLoading, error: authError } = useAuth();
  const [invitation, setInvitation] = useState<TripSharePreview | null>(null);
  const [loadingInvitation, setLoadingInvitation] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading || !client || !user) return;
    let active = true;
    previewTripShareLink(client, token)
      .then((preview) => {
        if (active) setInvitation(preview);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Não foi possível validar este convite.");
      })
      .finally(() => {
        if (active) setLoadingInvitation(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, client, token, user]);

  async function acceptInvitation() {
    if (!client) return;
    setAccepting(true);
    setError("");
    try {
      const tripId = await acceptTripShareLink(client, token);
      router.replace(`/viagens/${encodeURIComponent(tripId)}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível aceitar este convite.");
      setAccepting(false);
    }
  }

  if (authLoading) {
    return <main className="grid min-h-screen place-items-center text-sm text-stone-400">Verificando sua conta...</main>;
  }
  if (!client) {
    return <main className="grid min-h-screen place-items-center px-5 text-center text-sm text-stone-400">Configure o Supabase para abrir este convite.</main>;
  }
  if (!user) return <AuthScreen client={client} initialError={authError} returnTo={`/compartilhar/${encodeURIComponent(token)}`} />;

  return (
    <main className="grid min-h-screen place-items-center px-5 py-10">
      <section className="w-full max-w-lg rounded-[28px] border border-[#292433] bg-[#0f0d15] p-6 sm:p-8">
        <p className="section-eyebrow">CONVITE DE CHECKLIST</p>
        <h1 className="mt-2 text-3xl">Uma viagem foi compartilhada com você</h1>
        {loadingInvitation ? (
          <p className="mt-4 text-sm text-stone-400">Validando o convite...</p>
        ) : invitation ? (
          <>
            <p className="mt-4 text-sm text-stone-300">
              <strong>{invitation.trip_name || "Checklist de viagem"}</strong>
            </p>
            <p className="mt-2 text-sm leading-6 text-stone-400">
              Você receberá acesso de {invitation.access_level === "edit" ? "edição" : "somente leitura"} a este checklist.
              Os outros dados da conta, incluindo o Meu Bolso, não serão compartilhados.
            </p>
            {invitation.owner_user_id === user.id ? (
              <p role="status" className="mt-4 text-sm text-stone-400">Esta viagem já pertence à sua conta.</p>
            ) : (
              <button
                type="button"
                disabled={accepting}
                onClick={acceptInvitation}
                className="font-display mt-5 min-h-12 w-full rounded-full bg-[#29CC81] px-5 text-sm text-[#03180B] hover:bg-[#ff75a9] disabled:opacity-60"
              >
                {accepting ? "Aceitando..." : "Aceitar e abrir checklist"}
              </button>
            )}
          </>
        ) : (
          <p role="alert" className="mt-4 text-sm leading-6 text-rose-200">
            {error || "Este convite não é válido ou já foi revogado."}
          </p>
        )}
        {error && invitation && <p role="alert" className="mt-3 text-sm text-rose-200">{error}</p>}
        <Link href="/" className="mt-5 inline-block text-sm text-[#4de0ff] hover:text-[#a88bff]">
          Voltar às minhas viagens
        </Link>
      </section>
    </main>
  );
}
