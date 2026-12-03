"use client";

import {
  LuArrowLeft as ArrowLeft,
  LuBath as Bath,
  LuBriefcaseBusiness as BriefcaseBusiness,
  LuCalendarDays as CalendarDays,
  LuCheck as Check,
  LuChevronDown as ChevronDown,
  LuCircle as Circle,
  LuCircleCheck as CircleCheck,
  LuCloudSun as CloudSun,
  LuFileText as FileText,
  LuHeartPulse as HeartPulse,
  LuLuggage as Luggage,
  LuList as List,
  LuPencil as Pencil,
  LuPlus as Plus,
  LuSave as Save,
  LuShirt as Shirt,
  LuShare2 as Share2,
  LuTag as Tag,
  LuTentTree as TentTree,
  LuTrash2 as Trash2,
  LuUmbrella as Umbrella,
  LuX as X,
  LuZap as Zap,
} from "react-icons/lu";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { VoiceInput } from "@/components/VoiceInput";
import { useAuth } from "@/components/AuthProvider";
import { TripShareDialog } from "@/components/TripShareDialog";
import {
  ChecklistCategory,
  createId,
  formatCountdown,
  getCountdownDays,
  getTrip,
  getTripPermission,
  getTripProgress,
  removeTrip,
  saveTrip,
  splitUserItems,
  Trip,
  TripPermission,
} from "@/lib/trips";

function getCategoryIcon(name: string) {
  const label = name.toLocaleLowerCase("pt-BR");
  if (label.includes("roupa")) return Shirt;
  if (label.includes("higiene") || label.includes("banho")) return Bath;
  if (label.includes("saúde")) return HeartPulse;
  if (label.includes("eletrônico")) return Zap;
  if (label.includes("documento") || label.includes("dinheiro")) return FileText;
  if (label.includes("praia")) return Umbrella;
  if (label.includes("acampamento") || label.includes("trilha")) return TentTree;
  if (label.includes("frio")) return CloudSun;
  if (label.includes("passeio")) return BriefcaseBusiness;
  return Tag;
}

export default function TripChecklistPage() {
  return (
    <Suspense fallback={<div className="min-h-screen animate-pulse bg-[#f7f6f1]" />}>
      <TripChecklistContent />
    </Suspense>
  );
}

function TripChecklistContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { client, user, loading: authLoading, configured } = useAuth();
  const tripId = params.id;
  const tripRef = useRef<Trip | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [permission, setPermission] = useState<TripPermission | null>(null);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [loadedTripKey, setLoadedTripKey] = useState("");
  const [error, setError] = useState("");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [quickItem, setQuickItem] = useState("");
  const [quickCategory, setQuickCategory] = useState("");
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [categoryDraft, setCategoryDraft] = useState("");
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [itemDraft, setItemDraft] = useState("");
  const [editingTripName, setEditingTripName] = useState(false);
  const [tripNameDraft, setTripNameDraft] = useState("");
  const [editingDepartureDate, setEditingDepartureDate] = useState(false);
  const [departureDateDraft, setDepartureDateDraft] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const saveVersion = useRef(0);
  const expectedUpdatedAt = useRef("");
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const pendingSave = useRef(false);
  const loading = authLoading || loadedTripKey !== `${user?.id ?? ""}:${tripId}`;

  useEffect(() => {
    if (authLoading) return;
    const userId = user?.id;
    if (!configured || !client || !userId) {
      router.replace("/");
      return;
    }

    let active = true;
    const requestKey = `${userId}:${tripId}`;
    Promise.all([getTrip(client, tripId), getTripPermission(client, userId, tripId)])
      .then(([loadedTrip, loadedPermission]) => {
        if (!active) return;
        if (!loadedTrip || !loadedPermission) {
          setError("Esta viagem não foi encontrada na sua conta.");
          return;
        }
        tripRef.current = loadedTrip;
        expectedUpdatedAt.current = loadedTrip.updatedAt;
        setTrip(loadedTrip);
        setPermission(loadedPermission);
        setError("");
        setExpanded(loadedTrip.categories.slice(0, 2).map((category) => category.id));
        setQuickCategory(loadedTrip.categories[0]?.id ?? "");
        setTripNameDraft(loadedTrip.name);
        setDepartureDateDraft(loadedTrip.departureDate ?? "");
      })
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Não foi possível carregar esta viagem."),
      )
      .finally(() => {
        if (active) setLoadedTripKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [authLoading, client, configured, router, tripId, user?.id]);

  const activeTripId = trip?.id;

  useEffect(() => {
    if (!client || !activeTripId || !permission) return;

    const channel = client
      .channel(`trip-updates-${activeTripId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "trips", filter: `id=eq.${activeTripId}` },
        (payload) => {
          if (pendingSave.current) return;
          const row = payload.new as { data?: unknown; updated_at?: unknown };
          if (
            typeof row.updated_at !== "string" ||
            typeof row.data !== "object" ||
            row.data === null
          ) return;
          const incomingData = row.data as Trip;
          const incomingTime = Date.parse(row.updated_at);
          const currentTime = Date.parse(expectedUpdatedAt.current);
          if (
            !Number.isFinite(incomingTime) ||
            !Number.isFinite(currentTime) ||
            incomingTime <= currentTime ||
            typeof incomingData.name !== "string" ||
            !Array.isArray(incomingData.categories)
          ) return;

          const incomingTrip = { ...incomingData, id: activeTripId, updatedAt: row.updated_at };
          tripRef.current = incomingTrip;
          expectedUpdatedAt.current = row.updated_at;
          setTrip(incomingTrip);
          setSaveStatus("saved");
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setError("A atualização em tempo real não está disponível. Recarregue a página para ver as alterações recentes.");
        }
      });

    return () => {
      void client.removeChannel(channel);
    };
  }, [activeTripId, client, permission]);

  function updateTrip(update: (current: Trip) => Trip) {
    const current = tripRef.current;
    if (!current || !client || !user || (permission !== "owner" && permission !== "edit")) return;
    const previousUpdatedAt = Date.parse(current.updatedAt);
    const currentTime = Date.parse(new Date().toISOString());
    const updatedAt = new Date(
      Math.max(currentTime, Number.isFinite(previousUpdatedAt) ? previousUpdatedAt + 1 : currentTime),
    ).toISOString();
    const updated = { ...update(current), updatedAt };
    tripRef.current = updated;
    setTrip(updated);
    setError("");
    pendingSave.current = true;
    setSaveStatus("saving");
    const version = ++saveVersion.current;
    saveQueue.current = saveQueue.current
      .catch(() => undefined)
      .then(async () => {
        const latestTrip = tripRef.current;
        if (!latestTrip) return;
        await saveTrip(client, user.id, latestTrip, expectedUpdatedAt.current);
        expectedUpdatedAt.current = latestTrip.updatedAt;
        if (version === saveVersion.current) {
          pendingSave.current = false;
          setSaveStatus("saved");
        }
      })
      .catch(async (reason: unknown) => {
        if (version !== saveVersion.current) return;
        pendingSave.current = false;
        setSaveStatus("error");
        const message = reason instanceof Error ? reason.message : "Não foi possível salvar as alterações.";
        if (message.startsWith("Conflito:")) {
          try {
            const latestTrip = await getTrip(client, tripId);
            if (latestTrip) {
              tripRef.current = latestTrip;
              expectedUpdatedAt.current = latestTrip.updatedAt;
              setTrip(latestTrip);
            }
          } catch {
            setError(`${message} Não foi possível atualizar a cópia local; atualize a página.`);
            return;
          }
          setError(`${message} Suas alterações locais não foram salvas; revise o conteúdo atualizado.`);
          return;
        }
        setError(message);
      });
  }

  function toggleItem(categoryId: string, itemId: string) {
    updateTrip((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id !== categoryId
          ? category
          : {
              ...category,
              items: category.items.map((item) =>
                item.id === itemId ? { ...item, checked: !item.checked } : item,
              ),
            },
      ),
    }));
  }

  function addItems(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const names = splitUserItems(quickItem);
    if (!names.length || !quickCategory) return;
    updateTrip((current) => ({
      ...current,
      categories: current.categories.map((category) => {
        if (category.id !== quickCategory) return category;
        const existing = new Set(category.items.map((item) => item.name.toLocaleLowerCase("pt-BR")));
        const additions = names
          .filter((name) => !existing.has(name.toLocaleLowerCase("pt-BR")))
          .map((name) => ({ id: createId(), name, checked: false }));
        return { ...category, items: [...category.items, ...additions] };
      }),
    }));
    setQuickItem("");
  }

  function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newCategoryName.trim();
    if (!name) return;
    const category: ChecklistCategory = { id: createId(), name, items: [] };
    updateTrip((current) => ({ ...current, categories: [...current.categories, category] }));
    setNewCategoryName("");
    setExpanded((current) => [...current, category.id]);
    setQuickCategory(category.id);
  }

  function saveCategoryName(categoryId: string) {
    const name = categoryDraft.trim();
    if (name) {
      updateTrip((current) => ({
        ...current,
        categories: current.categories.map((category) =>
          category.id === categoryId ? { ...category, name } : category,
        ),
      }));
    }
    setEditingCategory(null);
  }

  function saveItemName(itemId: string, categoryId: string) {
    const name = itemDraft.trim();
    if (name) {
      updateTrip((current) => ({
        ...current,
        categories: current.categories.map((category) =>
          category.id !== categoryId
            ? category
            : {
                ...category,
                items: category.items.map((item) => (item.id === itemId ? { ...item, name } : item)),
              },
        ),
      }));
    }

    setEditingItem(null);
  }

  function saveDepartureDate() {
    updateTrip((current) => ({
      ...current,
      departureDate: departureDateDraft || undefined,
    }));
    setEditingDepartureDate(false);
  }

  function removeCategory(categoryId: string) {
    if (!window.confirm("Excluir esta categoria e todos os itens dela?")) return;
    updateTrip((current) => ({
      ...current,
      categories: current.categories.filter((category) => category.id !== categoryId),
    }));
    setExpanded((current) => current.filter((id) => id !== categoryId));
    if (selectedCategoryId === categoryId) setSelectedCategoryId(null);
    if (quickCategory === categoryId) setQuickCategory("");
  }

  function removeItem(categoryId: string, itemId: string) {
    updateTrip((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === categoryId
          ? { ...category, items: category.items.filter((item) => item.id !== itemId) }
          : category,
      ),
    }));
  }

  async function deleteTrip() {
    if (!client || !user || permission !== "owner") return;
    if (!window.confirm("Excluir esta viagem e o checklist salvo na sua conta?")) return;
    try {
      await removeTrip(client, tripId);
      router.push("/");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível excluir a viagem.");
    }
  }

  function handleEditKey(event: KeyboardEvent<HTMLInputElement>, save: () => void, cancel: () => void) {
    if (event.key === "Enter") {
      event.preventDefault();
      save();
    } else if (event.key === "Escape") {
      cancel();
    }
  }

  if (authLoading || loading) {
    return (
      <main className="min-h-screen px-5 py-8">
        <div className="mx-auto max-w-4xl">
          <div className="h-6 w-28 animate-pulse rounded bg-[#17141e]" />
          <div className="mt-8 h-44 animate-pulse rounded-[28px] bg-[#17141e]" />
          <div className="mt-5 h-24 animate-pulse rounded-3xl bg-[#17141e]" />
        </div>
      </main>
    );
  }

  if (!trip) {
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <div className="max-w-sm text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0b3219] text-[#29CC81]"><Luggage size={25} /></span>
          <h1 className="mt-4 text-xl font-semibold text-[#29372e]">Não encontramos essa viagem</h1>
          <p role="alert" className="mt-2 text-sm text-stone-500">{error}</p>
          <Link href="/" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#29CC81] px-5 text-sm font-semibold text-[#03180B]">
            <ArrowLeft size={16} /> Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  const canEdit = permission === "owner" || permission === "edit";
  const isOwner = permission === "owner";
  const progress = getTripProgress(trip);
  const visibleCategories = trip.categories
    .map((category) => ({
      ...category,
      items: category.items.filter((item) =>
        filter === "all" ? true : filter === "done" ? item.checked : !item.checked,
      ),
      totalItems: category.items.length,
      completedItems: category.items.filter((item) => item.checked).length,
    }))
    .filter(
      (category) =>
        (!selectedCategoryId || category.id === selectedCategoryId) &&
        (filter === "all" || category.items.length > 0),
    );

  return (
    <main className="min-h-screen pb-20">
      <header className="mx-auto flex w-full max-w-5xl items-center px-5 py-4 sm:px-8">
        <Link href="/" className="inline-flex min-h-10 items-center gap-2 rounded-full pr-3 text-sm font-semibold text-[#9CB3A4] transition hover:text-[#F4F7F5]">
          <ArrowLeft size={17} />
          Todas as viagens
        </Link>
      </header>

      <div className="mx-auto w-full max-w-5xl px-5 sm:px-8">
        <section className="rounded-[26px] border border-[#174126] bg-[#052210] p-5 text-[#F4F7F5] shadow-[0_16px_48px_rgba(0,0,0,0.2)] sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              {editingTripName && canEdit ? (
                <div className="flex max-w-xl items-center gap-2">
                  <input
                    autoFocus
                    value={tripNameDraft}
                    onChange={(event) => setTripNameDraft(event.target.value)}
                    onKeyDown={(event) => handleEditKey(
                      event,
                      () => {
                        const name = tripNameDraft.trim();
                        if (name) updateTrip((current) => ({ ...current, name }));
                        setEditingTripName(false);
                      },
                      () => { setTripNameDraft(trip.name); setEditingTripName(false); },
                    )}
                    aria-label="Nome da viagem"
                    className="min-w-0 flex-1 rounded-xl border border-[#275138] bg-[#03180B] px-3 py-2 text-2xl font-semibold text-[#F4F7F5] outline-none focus:border-[#4DE0FF] sm:text-3xl"
                  />
                  <button
                    type="button"
                    aria-label="Salvar nome"
                    onClick={() => {
                      const name = tripNameDraft.trim();
                      if (name) updateTrip((current) => ({ ...current, name }));
                      setEditingTripName(false);
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0b3219] text-[#29CC81] hover:bg-white/10"
                  ><Check size={18} /></button>
                  <button
                    type="button"
                    aria-label="Cancelar edição"
                    onClick={() => { setTripNameDraft(trip.name); setEditingTripName(false); }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0b3219] text-[#9CB3A4] hover:bg-white/10"
                  ><X size={18} /></button>
                </div>
              ) : canEdit ? (
                <button
                  type="button"
                  onClick={() => { setTripNameDraft(trip.name); setEditingTripName(true); }}
                  className="font-display group flex items-center gap-2 text-left text-2xl tracking-tight text-[#F4F7F5] sm:text-3xl"
                >
                  {trip.name}
                  <span className="text-[#9CB3A4] opacity-0 transition group-hover:opacity-100"><Pencil size={15} /></span>
                </button>
              ) : (
                <h1 className="font-display text-2xl tracking-tight text-[#F4F7F5] sm:text-3xl">{trip.name}</h1>
              )}
              {editingDepartureDate && canEdit ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor="departure-date">Data da viagem</label>
                  <input
                    id="departure-date"
                    autoFocus
                    type="date"
                    value={departureDateDraft}
                    onChange={(event) => setDepartureDateDraft(event.target.value)}
                    className="text-field max-w-52"
                  />
                  <button type="button" onClick={saveDepartureDate} aria-label="Salvar data" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#29CC81] text-[#03180B]"><Check size={17} /></button>
                  <button type="button" onClick={() => { setDepartureDateDraft(trip.departureDate ?? ""); setEditingDepartureDate(false); }} aria-label="Cancelar data" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0b3219] text-[#9CB3A4]"><X size={17} /></button>
                </div>
              ) : canEdit ? (
                <button
                  type="button"
                  onClick={() => setEditingDepartureDate(true)}
                  className={`mt-2 inline-flex min-h-8 items-center gap-2 rounded-full px-3 text-sm font-medium transition ${
                    trip.departureDate
                      ? "bg-[#30270e] text-[#C29009]"
                      : "bg-[#0b3219] text-[#9CB3A4] hover:text-[#FFAD67]"
                  }`}
                >
                    {trip.departureDate && <span className="h-1.5 w-1.5 rounded-full bg-[#C29009] shadow-[0_0_8px_rgba(255,173,103,0.28)]" />}
                    <CalendarDays size={15} />
                  {trip.departureDate
                    ? formatCountdown(getCountdownDays(trip.departureDate))
                    : "Adicionar data da viagem"}
                  <Pencil size={12} />
                </button>
              ) : trip.departureDate ? (
                <p className="mt-2 inline-flex min-h-8 items-center gap-2 rounded-full bg-[#30270e] px-3 text-sm font-medium text-[#C29009]">
                  <CalendarDays size={15} />
                  {formatCountdown(getCountdownDays(trip.departureDate))}
                </p>
              ) : null}
              {!isOwner && (
                <p className="mt-3 inline-flex rounded-full bg-white/10 px-3 py-1.5 text-xs text-[#dce8df]">
                  {permission === "edit" ? "Compartilhada com você · pode editar" : "Compartilhada com você · somente leitura"}
                </p>
              )}
            </div>
            {isOwner && (
              <button
                type="button"
                onClick={() => setShowShareDialog(true)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-[#F4F7F5] hover:bg-white/15"
              >
                <Share2 size={16} /> Compartilhar
              </button>
            )}
          </div>
          <div
            className="mt-5 h-1 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label="Progresso da mala"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-[#29CC81] shadow-[0_0_8px_rgba(255,77,145,0.2)] transition-all duration-500" style={{ width: `${progress.percent}%` }} />
          </div>
        </section>

        {error && (
          <div role="alert" className="mt-4 flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Fechar aviso"><X size={17} /></button>
          </div>
        )}

        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="section-eyebrow">CHECKLIST PERSONALIZÁVEL</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#29372e]">O que vai na mala?</h2>
              <p className="mt-1 text-sm text-stone-500">
                {canEdit ? "Marque o que já separou. Toque no nome para editar." : "Checklist compartilhado em modo de somente leitura."}
              </p>
            </div>
            {isOwner && (
              <button
                type="button"
                onClick={deleteTrip}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-stone-500 transition hover:bg-[#D43F36]/10 hover:text-[#D43F36]"
              >
                <Trash2 size={14} /> Excluir viagem
              </button>
            )}
          </div>

          <div className="category-pills -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0" aria-label="Filtrar por categoria">
            <button
              type="button"
              aria-pressed={selectedCategoryId === null}
              onClick={() => setSelectedCategoryId(null)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition ${
                selectedCategoryId === null
                  ? "border-[#0075C2] bg-[#0075C2]/15 text-[#F4F7F5] shadow-[0_0_8px_rgba(77,224,255,0.12)]"
                  : "border-[#21442d] bg-[#082510] text-[#9CB3A4] hover:border-[#4DE0FF]/60"
              }`}
            >
              <List size={15} /> Todas
            </button>
            {trip.categories.map((category) => {
              const CategoryIcon = getCategoryIcon(category.name);
              const selected = selectedCategoryId === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedCategoryId(category.id)}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition ${
                    selected
                      ? "border-[#0075C2] bg-[#0075C2]/15 text-[#F4F7F5] shadow-[0_0_8px_rgba(77,224,255,0.12)]"
                      : "border-[#21442d] bg-[#082510] text-[#9CB3A4] hover:border-[#A88BFF]/60"
                  }`}
                >
                  <CategoryIcon size={14} className={selected ? "text-[#84C04F]" : "text-[#9CB3A4]"} />
                  {category.name}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {([
              ["all", "Tudo", progress.total],
              ["pending", "Falta separar", progress.total - progress.completed],
              ["done", "Já está na mala", progress.completed],
            ] as const).map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={`min-h-10 rounded-full px-4 text-xs font-semibold transition ${
                  filter === value
                    ? "bg-[#29CC81] text-[#03180B] shadow-[0_0_8px_rgba(255,77,145,0.15)]"
                    : "border border-[#21442d] bg-[#082510] text-[#9CB3A4] hover:border-[#A88BFF]/50 hover:text-[#F4F7F5]"
                }`}
              >
                {label} <span className={filter === value ? "ml-1 text-[#03180B]/70" : "ml-1 text-[#9CB3A4]"}>{count}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            {visibleCategories.map((category) => {
              const isExpanded = expanded.includes(category.id);
              const CategoryIcon = getCategoryIcon(category.name);
              return (
                <section key={category.id} className="overflow-hidden rounded-[22px] border border-[#e8e6dd] bg-white shadow-[0_6px_20px_rgba(54,58,43,0.025)]">
                  <div className="flex items-center gap-2 p-3 sm:p-4">
                    {editingCategory === category.id && canEdit ? (
                      <div className="flex min-h-12 min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f3ed] text-[#537b60]">
                          <CategoryIcon size={19} strokeWidth={1.8} />
                        </span>
                        <input
                          autoFocus
                          value={categoryDraft}
                          onChange={(event) => setCategoryDraft(event.target.value)}
                          onKeyDown={(event) => handleEditKey(event, () => saveCategoryName(category.id), () => setEditingCategory(null))}
                          onBlur={() => saveCategoryName(category.id)}
                          aria-label="Nome da categoria"
                          className="min-w-0 max-w-48 rounded-lg border border-[#a8b8aa] px-2 py-1 text-sm font-semibold text-[#29372e] outline-none focus:ring-2 focus:ring-[#4DE0FF]"
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpanded((current) => current.includes(category.id) ? current.filter((id) => id !== category.id) : [...current, category.id])}
                        className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl text-left"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f3ed] text-[#537b60]">
                          <CategoryIcon size={19} strokeWidth={1.8} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="font-display block text-sm text-[#34473a]">{category.name}</span>
                          <span className="mt-0.5 block text-xs text-stone-500">
                            {category.completedItems} de {category.totalItems} separados
                          </span>
                        </span>
                        <ChevronDown size={18} className={`shrink-0 text-stone-400 transition ${isExpanded ? "rotate-180" : ""}`} />
                      </button>
                    )}
                    {canEdit && (
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          aria-label={`Renomear ${category.name}`}
                          title="Renomear categoria"
                          onClick={() => { setEditingCategory(category.id); setCategoryDraft(category.name); setExpanded((current) => current.includes(category.id) ? current : [...current, category.id]); }}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-stone-400 hover:bg-white/10 hover:text-[#A88BFF]"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Excluir categoria ${category.name}`}
                          title="Excluir categoria"
                          onClick={() => removeCategory(category.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-stone-400 hover:bg-[#D43F36]/10 hover:text-[#D43F36]"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="border-t border-[#f0efe9] px-3 pb-3 sm:px-4 sm:pb-4">
                      {category.items.length === 0 ? (
                        <p className="px-2 py-4 text-sm text-stone-500">Ainda não há itens nesta categoria.</p>
                      ) : (
                        <ul className="divide-y divide-[#f3f2ed]">
                          {category.items.map((item) => (
                            <li key={item.id} className="group flex min-h-14 items-center gap-3 py-2">
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={item.checked}
                                aria-label={`${item.checked ? "Desmarcar" : "Marcar"} ${item.name}`}
                                disabled={!canEdit}
                                onClick={() => toggleItem(category.id, item.id)}
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                                  item.checked
                                    ? "border-[#29CC81] bg-[#29CC81] text-[#03180B] shadow-[0_0_8px_rgba(255,77,145,0.2)]"
                                    : "border-[#33513c] bg-[#082510] text-transparent hover:border-[#A88BFF]"
                                }`}
                              >
                                {item.checked ? <Check size={14} strokeWidth={2.5} /> : <Circle size={12} />}
                              </button>
                              {editingItem === item.id && canEdit ? (
                                <input
                                  autoFocus
                                  value={itemDraft}
                                  onChange={(event) => setItemDraft(event.target.value)}
                                  onKeyDown={(event) => handleEditKey(event, () => saveItemName(item.id, category.id), () => setEditingItem(null))}
                                  onBlur={() => saveItemName(item.id, category.id)}
                                  aria-label="Editar item"
                                  className="min-w-0 flex-1 rounded-lg border border-[#a8b8aa] px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#4DE0FF]"
                                />
                              ) : (
                                <span className={`min-w-0 flex-1 text-sm ${item.checked ? "text-stone-400 line-through" : "text-[#3d4940]"}`}>
                                  {item.name}
                                </span>
                              )}
                              {item.checked && <CircleCheck size={15} className="mr-1 text-[#73917b]" />}
                              {canEdit && (
                                <div className="flex shrink-0 items-center opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                                  <button
                                    type="button"
                                    aria-label={`Editar ${item.name}`}
                                    onClick={() => { setEditingItem(item.id); setItemDraft(item.name); }}
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-stone-400 hover:bg-white/10 hover:text-[#A88BFF]"
                                  ><Pencil size={15} /></button>
                                  <button
                                    type="button"
                                    aria-label={`Remover ${item.name}`}
                                    onClick={() => removeItem(category.id, item.id)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-stone-400 hover:bg-[#D43F36]/10 hover:text-[#D43F36]"
                                  ><X size={15} /></button>
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                      {filter !== "done" && canEdit && (
                        <button
                          type="button"
                          onClick={() => { setQuickCategory(category.id); document.getElementById("quick-add-item")?.focus(); }}
                          className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-xs font-semibold text-[#537b60] hover:bg-white/10"
                        >
                          <Plus size={14} /> Adicionar item nesta categoria
                        </button>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {filter !== "done" && canEdit && (
            <section className="mt-5 rounded-[22px] border border-[#dfe5dc] bg-[#f2f4ef] p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#537b60]"><Plus size={18} /></span>
                <div>
                  <h3 className="text-sm font-semibold text-[#34473a]">Inclua o que é importante para você</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Pode digitar ou ditar um ou mais itens.</p>
                </div>
              </div>
              <form onSubmit={addItems} className="mt-4 space-y-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_190px_auto]">
                  <input
                    id="quick-add-item"
                    value={quickItem}
                    onChange={(event) => setQuickItem(event.target.value)}
                    placeholder="Ex.: livro, câmera, carregador portátil"
                    aria-label="Novos itens"
                    className="text-field min-h-11"
                  />
                  <select
                    value={quickCategory}
                    onChange={(event) => setQuickCategory(event.target.value)}
                    aria-label="Categoria dos novos itens"
                    className="text-field min-h-11"
                  >
                    <option value="" disabled>Escolha uma categoria</option>
                    {trip.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                  <button
                    type="submit"
                    disabled={!quickItem.trim() || !quickCategory}
                    className="font-display inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#29CC81] px-4 text-sm text-[#03180B] hover:bg-[#ff75a9] disabled:cursor-not-allowed disabled:opacity-50"
                  ><Plus size={16} /> Adicionar</button>
                </div>
                <VoiceInput
                  onTranscript={(text) => setQuickItem((current) => [current.trim(), text].filter(Boolean).join(", "))}
                  disabled={!quickCategory}
                />
              </form>
            </section>
          )}

          {filter === "all" && canEdit && (
            <form onSubmit={addCategory} className="mt-4 flex flex-col gap-2 rounded-[20px] border border-dashed border-[#d8d8ce] bg-white/60 p-4 sm:flex-row">
              <input
                value={newCategoryName}
                onChange={(event) => setNewCategoryName(event.target.value)}
                placeholder="Nome de uma nova categoria"
                aria-label="Nome da nova categoria"
                className="text-field min-h-11 flex-1"
              />
              <button
                type="submit"
                disabled={!newCategoryName.trim()}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#d9e2d8] bg-white px-4 text-sm font-semibold text-[#315746] hover:bg-white/10 disabled:opacity-50"
              ><Plus size={16} /> Criar categoria</button>
            </form>
          )}

          {filter !== "all" && visibleCategories.length === 0 && (
            <div className="mt-5 rounded-2xl bg-white px-5 py-8 text-center text-sm text-stone-500">
              {filter === "pending" ? "Tudo separado. Você está pronto para viajar!" : "Você ainda não marcou nenhum item como separado."}
            </div>
          )}
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e3d9] pt-5 text-xs text-stone-500">
          <Link href="/" className="inline-flex items-center gap-1.5 font-semibold text-[#537b60] hover:text-[#A88BFF]"><ArrowLeft size={14} /> Voltar para suas viagens</Link>
          <span aria-live="polite" className={`inline-flex items-center gap-1.5 ${saveStatus === "error" ? "text-rose-700" : ""}`}>
            <Save size={13} />
            {permission === "read"
              ? "Somente leitura"
              : saveStatus === "saving"
                ? "Salvando alterações…"
                : saveStatus === "error"
                  ? "Falha ao salvar"
                  : "Alterações salvas"}
          </span>
        </div>
      </div>
      {isOwner && client && showShareDialog && (
        <TripShareDialog
          client={client}
          tripId={trip.id}
          tripName={trip.name}
          onClose={() => setShowShareDialog(false)}
        />
      )}
    </main>
  );
}

