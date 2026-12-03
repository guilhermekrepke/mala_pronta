"use client";

import {
  LuArrowRight as ArrowRight,
  LuBuilding2,
  LuCalendarDays as CalendarDays,
  LuCheck as Check,
  LuChevronRight as ChevronRight,
  LuCircleHelp as CircleHelp,
  LuCompass as Compass,
  LuHotel,
  LuLuggage as Luggage,
  LuLogOut as LogOut,
  LuMapPin as MapPin,
  LuPlus as Plus,
  LuSnowflake,
  LuSparkles as Sparkles,
  LuTentTree,
  LuTrees,
  LuWallet as Wallet,
  LuWaves,
  LuX as X,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { VoiceInput } from "@/components/VoiceInput";
import { AuthScreen } from "@/components/AuthScreen";
import { useAuth } from "@/components/AuthProvider";
import {
  contextOptions,
  createId,
  findCategoryIndex,
  formatCountdown,
  getCountdownDays,
  getLocalTrips,
  getTripProgress,
  getTrips,
  makeStarterCategories,
  saveTrip,
  splitUserItems,
  Trip,
  TripListItem,
  TripContext,
} from "@/lib/trips";

const contextIcons: Record<TripContext, IconType> = {
  beach: LuWaves,
  stay: LuHotel,
  camping: LuTentTree,
  city: LuBuilding2,
  cold: LuSnowflake,
  nature: LuTrees,
};

export default function Home() {
  const router = useRouter();
  const { client, user, loading: authLoading, error: authError } = useAuth();
  const [trips, setTrips] = useState<TripListItem[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [localTrips, setLocalTrips] = useState<Trip[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [tripName, setTripName] = useState("");
  const [destination, setDestination] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [contexts, setContexts] = useState<TripContext[]>([]);
  const [userItems, setUserItems] = useState("");
  const loading = Boolean(user && loadedUserId !== user.id);

  useEffect(() => {
    let active = true;
    const userId = user?.id;
    if (!client || !userId) return () => { active = false; };

    getTrips(client, userId)
      .then((loadedTrips) => {
        if (!active) return;
        setTrips(loadedTrips);
        setLoadedUserId(userId);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setTrips([]);
        setError(reason instanceof Error ? reason.message : "Não foi possível carregar as viagens.");
        setLoadedUserId(userId);
      });

    getLocalTrips()
      .then((loadedLocalTrips) => {
        if (active) setLocalTrips(loadedLocalTrips);
      })
      .catch((reason: unknown) =>
        active && setError(reason instanceof Error ? reason.message : "Não foi possível verificar as listas deste aparelho."),
      );

    return () => {
      active = false;
    };
  }, [client, user?.id]);

  useEffect(() => {
    if (!showCreate) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [showCreate]);

  const stats = useMemo(() => {
    const progress = trips.map(getTripProgress);
    return {
      totalTrips: trips.length,
      completedItems: progress.reduce((sum, item) => sum + item.completed, 0),
      totalItems: progress.reduce((sum, item) => sum + item.total, 0),
    };
  }, [trips]);

  const nextTripId = useMemo(() => {
    const upcoming = trips
      .map((trip) => ({ trip, days: getCountdownDays(trip.departureDate) }))
      .filter((entry): entry is { trip: TripListItem; days: number } => entry.days !== null && entry.days >= 0)
      .sort((a, b) => a.days - b.days);
    return upcoming[0]?.trip.id ?? null;
  }, [trips]);

  function toggleContext(context: TripContext) {
    setContexts((current) =>
      current.includes(context) ? current.filter((item) => item !== context) : [...current, context],
    );
  }

  function addTranscript(transcript: string) {
    setUserItems((current) => [current.trim(), transcript].filter(Boolean).join(", "));
  }

  async function createTrip(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !user) return;
    setSaving(true);
    setError("");

    const now = new Date().toISOString();
    const categories = makeStarterCategories(contexts);
    const customItems = splitUserItems(userItems);
    customItems.forEach((name) => {
      const alreadyAdded = categories.some((category) =>
        category.items.some((item) => item.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR")),
      );
      if (alreadyAdded) return;
      const index = findCategoryIndex(categories, name);
      if (index >= 0) {
        categories[index].items.push({ id: createId(), name, checked: false });
      } else {
        let otherCategory = categories.find((category) => category.name === "Outros");
        if (!otherCategory) {
          otherCategory = { id: createId(), name: "Outros", items: [] };
          categories.push(otherCategory);
        }
        otherCategory.items.push({ id: createId(), name, checked: false });
      }
    });

    const trip: Trip = {
      id: createId(),
      name: tripName.trim() || (destination.trim() ? `Viagem para ${destination.trim()}` : "Minha viagem"),
      destination: destination.trim(),
      departureDate: departureDate || undefined,
      contexts,
      categories,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await saveTrip(client, user.id, trip);
      setShowCreate(false);
      setSaving(false);
      router.push(`/viagens/${trip.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível criar a viagem.");
      setSaving(false);
    }
  }

  async function importLocalTrips() {
    if (!client || !user) return;
    setImporting(true);
    setError("");

    try {
      const existingIds = new Set(trips.map((trip) => trip.id));
      for (const trip of localTrips) {
        if (!existingIds.has(trip.id)) await saveTrip(client, user.id, trip);
      }
      setTrips(await getTrips(client, user.id));
      setLocalTrips([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível importar as listas deste aparelho.");
    } finally {
      setImporting(false);
    }
  }

  async function signOut() {
    if (!client) return;
    const { error: signOutError } = await client.auth.signOut();
    if (signOutError) setError(`Não foi possível sair da conta: ${signOutError.message}`);
  }

  function openCreate() {
    setTripName("");
    setDestination("");
    setDepartureDate("");
    setContexts([]);
    setUserItems("");
    setError("");
    setShowCreate(true);
  }

  if (authLoading) {
    return <main className="grid min-h-screen place-items-center text-sm text-stone-500">Verificando sua conta...</main>;
  }

  if (!client) {
    return (
      <main className="grid min-h-screen place-items-center px-5 py-10">
        <section className="w-full max-w-lg rounded-[28px] border border-[#292433] bg-[#0f0d15] p-6 sm:p-8">
          <h1 className="text-2xl text-[#f4f7f5]">Conecte o Mala Pronta ao Supabase</h1>
          <p className="mt-3 text-sm leading-6 text-stone-500">
            Crie um projeto no Supabase, copie a URL e a chave publicável para o arquivo <code>.env.local</code>
            e execute o SQL de <code>supabase/schema.sql</code> no SQL Editor do projeto.
          </p>
          <p className="mt-4 text-sm leading-6 text-stone-500">
            Use <code>.env.example</code> como modelo. Depois reinicie o servidor com <code>npm run dev</code>.
          </p>
        </section>
      </main>
    );
  }

  if (!user) return <AuthScreen client={client} initialError={authError} />;

  return (
    <main className="min-h-screen pb-16">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Mala Pronta, início">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0b3219] text-[#29CC81]">
            <Luggage size={21} strokeWidth={1.8} />
          </span>
          <span className="font-display text-[17px] tracking-tight text-[#233b30]">mala pronta</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/bolso"
            className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-xs text-stone-500 hover:bg-white/10 hover:text-[#f4f7f5]"
          >
            <Wallet size={15} />
            <span>Meu Bolso</span>
          </Link>
          <button type="button" onClick={signOut} className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-xs text-stone-500 hover:bg-white/10 hover:text-[#f4f7f5]">
            <LogOut size={15} />
            <span className="hidden sm:inline">{user.email}</span>
            <span className="sm:hidden">Sair</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="font-display inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29CC81] px-4 text-sm text-[#03180B] shadow-sm transition hover:bg-[#ff75a9] sm:px-5"
          >
            <Plus size={17} />
            <span className="hidden sm:inline">Nova viagem</span>
            <span className="sm:hidden">Nova</span>
          </button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <section className="relative mt-3 overflow-hidden rounded-[30px] bg-[#315746] px-6 py-8 text-white sm:px-10 sm:py-11 lg:px-12">
          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10 sm:right-14 sm:top-[-8rem] sm:h-96 sm:w-96" />
          <div className="absolute -right-4 top-12 hidden h-52 w-52 items-center justify-center rounded-full bg-[#416d59] text-[#c5d5c9] sm:flex">
            <Luggage size={94} strokeWidth={1.15} />
            <Sparkles className="absolute right-8 top-8 text-[#C29009]" size={22} />
          </div>
          <div className="relative max-w-[620px]">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-[#dce8df]">
              <Sparkles size={14} />
              Menos preocupação, mais viagem
            </div>
            <h1 className="max-w-[550px] text-[34px] font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[48px]">
              Tudo que você precisa. Nada do que não precisa.
            </h1>
            <p className="mt-4 max-w-[440px] text-sm leading-6 text-[#d2dfd5] sm:text-base">
              Monte sua lista do seu jeito, partindo de sugestões simples que você pode mudar a qualquer momento.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="font-display mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#29CC81] px-5 text-sm text-[#03180B] transition hover:bg-[#ff75a9]"
            >
              Planejar uma viagem
              <ArrowRight size={17} />
            </button>
          </div>
          <div className="relative mt-8 flex flex-wrap gap-2 sm:mt-10">
            {["Sugestões editáveis", "Sincronizado na nuvem", "Feito para celular"].map((item) => (
              <span key={item} className="rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs text-[#e2ebe4]">
                {item}
              </span>
            ))}
          </div>
        </section>

        <section className="mt-9">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="section-eyebrow">SEU ESPAÇO DE VIAGEM</p>
              <h2 className="mt-1 text-[25px] font-semibold tracking-tight text-[#29372e]">Suas viagens</h2>
            </div>
            {trips.length > 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="hidden min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-[#315746] hover:bg-white/10 sm:inline-flex"
              >
                <Plus size={16} />
                Criar viagem
              </button>
            )}
          </div>

          {localTrips.some((trip) => !trips.some((savedTrip) => savedTrip.id === trip.id)) && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#292433] bg-[#0f0d15] p-4">
              <p className="text-sm text-stone-400">Há listas antigas salvas neste aparelho que ainda não estão na nuvem.</p>
              <button
                type="button"
                disabled={importing}
                onClick={importLocalTrips}
                className="min-h-10 rounded-full bg-[#29CC81] px-4 text-xs font-semibold text-[#03180B] hover:bg-[#ff75a9] disabled:opacity-60"
              >
                {importing ? "Importando..." : "Importar para esta conta"}
              </button>
            </div>
          )}

          {error && !showCreate && (
            <div role="alert" className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {[0, 1].map((item) => <div key={item} className="h-48 animate-pulse rounded-3xl bg-[#eae9e2]" />)}
            </div>
          ) : trips.length === 0 ? (
            <div className="mt-5 rounded-[26px] border border-dashed border-[#d6d5ca] bg-white/55 px-5 py-9 text-center sm:py-11">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e9eee7] text-[#315746]">
                <Compass size={23} />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-[#29372e]">Sua próxima viagem começa aqui</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-stone-500">
                Crie uma viagem e comece com uma lista básica. Você decide o que fica e o que não precisa levar.
              </p>
              <button
                type="button"
                onClick={openCreate}
                className="font-display mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29CC81] px-5 text-sm text-[#03180B] hover:bg-[#ff75a9]"
              >
                <Plus size={17} />
                Criar minha primeira viagem
              </button>
            </div>
          ) : (
            <>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {trips.map((trip) => {
                  const progress = getTripProgress(trip);
                  return (
                    <Link
                      key={trip.id}
                      href={`/viagens/${trip.id}`}
                      className="group rounded-[24px] border border-[#e8e6dd] bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.2)] transition hover:-translate-y-0.5 hover:border-[#A88BFF] hover:shadow-[0_12px_30px_rgba(0,0,0,0.3)] sm:p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f0f3ed] text-[#315746]">
                          <Luggage size={20} />
                        </div>
                        <span className="flex items-center gap-1.5 rounded-full bg-[#f5f4ef] px-2.5 py-1 text-xs text-stone-500">
                        {trip.id === nextTripId && <span className="h-1.5 w-1.5 rounded-full bg-[#C29009] shadow-[0_0_8px_rgba(255,173,103,0.28)]" />}
                        <CalendarDays size={13} />
                        {trip.departureDate ? formatCountdown(getCountdownDays(trip.departureDate)) : "Sem data"}
                        </span>
                      </div>
                      <h3 className="mt-4 text-xl font-semibold tracking-tight text-[#29372e] group-hover:text-[#A88BFF]">{trip.name}</h3>
                      <p className="mt-1 flex min-h-5 items-center gap-1.5 text-sm text-stone-500">
                        {trip.destination ? <><MapPin size={14} />{trip.destination}</> : "Checklist pessoal"}
                      </p>
                      {trip.shareAccess !== "owner" && (
                        <span className="mt-2 inline-flex rounded-full bg-[#e9eee7] px-2.5 py-1 text-[11px] font-medium text-[#315746]">
                          Compartilhada · {trip.shareAccess === "edit" ? "pode editar" : "somente leitura"}
                        </span>
                      )}
                      <div className="mt-5">
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-medium text-stone-600">Progresso da mala</span>
                          <span className="text-stone-500">{progress.completed} de {progress.total} itens</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[#eeede7]">
                          <div className="h-full rounded-full bg-[#6e9479] transition-all" style={{ width: `${progress.percent}%` }} />
                        </div>
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-[#f0efe9] pt-4">
                        <span className="text-xs text-stone-500">
                          {progress.total - progress.completed === 0 ? "Tudo pronto para viajar" : `Faltam ${progress.total - progress.completed} itens`}
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full text-[#315746] transition group-hover:bg-white/10">
                          <ChevronRight size={18} />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl bg-[#eeeee7] px-4 py-3 text-xs text-stone-600">
                <span className="font-semibold text-[#384b3e]">{stats.totalTrips} {stats.totalTrips === 1 ? "viagem" : "viagens"}</span>
                <span>{stats.completedItems} de {stats.totalItems} itens já separados</span>
                <span className="inline-flex items-center gap-1.5"><Check size={13} className="text-[#4d765b]" /> Progresso sincronizado</span>
              </div>
            </>
          )}
        </section>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e3d9] pt-5 text-xs text-stone-500">
          <span>Mala Pronta · Seus planos ficam salvos na sua conta.</span>
          <span className="inline-flex items-center gap-1.5"><CircleHelp size={13} /> Uma lista flexível, do seu jeito.</span>
        </footer>
      </div>

      {showCreate && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#08070c]/80 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setShowCreate(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-trip-title"
            className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] bg-[#052210] p-5 shadow-2xl sm:rounded-[28px] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="section-eyebrow">NOVA AVENTURA</p>
                <h2 id="create-trip-title" className="mt-1 text-2xl font-semibold tracking-tight text-[#29372e]">Vamos preparar essa viagem?</h2>
                <p className="mt-1 text-sm text-stone-500">Comece com o básico e personalize tudo depois.</p>
              </div>
              <button
                type="button"
                aria-label="Fechar"
                disabled={saving}
                onClick={() => setShowCreate(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-stone-500 hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={createTrip} className="mt-6 space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="field-label">
                  Nome da viagem
                  <input
                    value={tripName}
                    onChange={(event) => setTripName(event.target.value)}
                    placeholder="Ex.: Férias de julho"
                    className="text-field"
                    maxLength={70}
                  />
                </label>
                <label className="field-label">
                  Para onde?
                  <input
                    value={destination}
                    onChange={(event) => setDestination(event.target.value)}
                    placeholder="Ex.: Florianópolis"
                    className="text-field"
                    maxLength={70}
                  />
                </label>
                <label className="field-label">
                  Data da viagem
                  <input
                    type="date"
                    value={departureDate}
                    onChange={(event) => setDepartureDate(event.target.value)}
                    className="text-field"
                  />
                </label>
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-[#34473a]">Que tipo de viagem combina?</legend>
                <p className="mt-1 text-xs text-stone-500">Escolha uma ou mais opções. Elas só acrescentam sugestões à lista.</p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {contextOptions.map((option) => {
                    const selected = contexts.includes(option.id);
                    const ContextIcon = contextIcons[option.id];
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleContext(option.id)}
                        className={`relative rounded-2xl border p-3 text-left transition ${
                          selected
                            ? "border-[#0075C2] bg-[#0075C2]/10 ring-1 ring-[#4DE0FF]"
                            : "border-[#e8e6dd] bg-white hover:border-[#A88BFF]"
                        }`}
                      >
                        {selected && <span className="absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#29CC81] text-[#03180B]"><Check size={11} /></span>}
                        <ContextIcon className="text-[#537b60]" size={21} aria-hidden="true" />
                        <span className="mt-1 block text-sm font-semibold text-[#34473a]">{option.name}</span>
                        <span className="mt-0.5 block text-[11px] leading-4 text-stone-500">{option.description}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor="trip-items" className="text-sm font-semibold text-[#34473a]">Já sabe o que quer levar?</label>
                  <span className="rounded-full bg-[#f1f0e9] px-2.5 py-1 text-[11px] text-stone-500">Opcional</span>
                </div>
                <textarea
                  id="trip-items"
                  value={userItems}
                  onChange={(event) => setUserItems(event.target.value)}
                  placeholder={"Digite os itens separados por vírgula ou em linhas novas.\nEx.: câmera, livro, carregador portátil"}
                  rows={3}
                  className="text-field min-h-24 resize-y"
                />
                <div className="mt-2">
                  <VoiceInput onTranscript={addTranscript} disabled={saving} />
                </div>
                <p className="mt-2 text-xs leading-5 text-stone-500">
                  O texto falado aparece aqui para você revisar. Separe cada item com vírgula ou em uma nova linha.
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-[#f0f1eb] p-3.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#537b60]"><Sparkles size={16} /></span>
                <div>
                  <p className="text-sm font-semibold text-[#34473a]">Uma base simples, que você controla</p>
                  <p className="mt-0.5 text-xs leading-5 text-stone-500">
                    A lista começa com itens úteis como toalha, travesseiro e coberta. Tire o que já existe no destino ou não faz sentido para você.
                  </p>
                </div>
              </div>

              {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}

              <div className="flex flex-col-reverse gap-2 border-t border-[#e9e7de] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowCreate(false)}
                  className="min-h-12 rounded-full px-5 text-sm font-semibold text-stone-600 hover:bg-white/10"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="font-display inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#29CC81] px-6 text-sm text-[#03180B] transition hover:bg-[#ff75a9] disabled:opacity-60"
                >
                  {saving ? "Criando viagem…" : "Criar checklist"}
                  {!saving && <ArrowRight size={17} />}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
