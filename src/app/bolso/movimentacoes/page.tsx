"use client";

import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import { LuTrash2 as Trash } from "react-icons/lu";
import { AuthScreen } from "@/components/AuthScreen";
import { FinanceHeader } from "@/components/FinanceHeader";
import { useAuth } from "@/components/AuthProvider";
import { VoiceInput } from "@/components/VoiceInput";
import {
  createFinanceEntry,
  createRecurringFinanceEntry,
  deleteFinanceEntry,
  FinanceEntry,
  FinanceKind,
  FinanceRecurrenceFrequency,
  FinanceRecurringRule,
  FinanceStatus,
  formatCentsForInput,
  formatMoney,
  getFinanceEntries,
  getFinanceRecurringRules,
  kindLabel,
  localDateInputValue,
  parseAmountToCents,
  parseVoiceEntry,
  statusLabel,
  stopFinanceRecurringRule,
  updateFinanceEntryStatus,
  updateFinanceEntry,
} from "@/lib/finance";

export default function FinanceEntriesPage() {
  return (
    <Suspense fallback={<main className="min-h-screen animate-pulse bg-[#08070c]" />}>
      <FinanceEntriesContent />
    </Suspense>
  );
}

function FinanceEntriesContent() {
  const { client, user, loading: authLoading, error: authError } = useAuth();
  const [entries, setEntries] = useState<FinanceEntry[]>([]);
  const [recurringRules, setRecurringRules] = useState<FinanceRecurringRule[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyEntryId, setBusyEntryId] = useState("");
  const [busyRuleId, setBusyRuleId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [kind, setKind] = useState<FinanceKind>("expense");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState(localDateInputValue);
  const [dueOn, setDueOn] = useState("");
  const [status, setStatus] = useState<FinanceStatus>("pending");
  const [accountLabel, setAccountLabel] = useState("");
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<FinanceRecurrenceFrequency | "">("");
  const [recurrenceEndsOn, setRecurrenceEndsOn] = useState("");

  const refreshEntries = useCallback(async () => {
    if (!client || !user) return;
    try {
      const loadedEntries = await getFinanceEntries(client, user.id);
      const loadedRules = await getFinanceRecurringRules(client, user.id);
      setEntries(loadedEntries);
      setRecurringRules(loadedRules);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível carregar os lançamentos.");
    }
  }, [client, user]);

  useEffect(() => {
    if (authLoading || !client || !user) return;
    let active = true;
    getFinanceEntries(client, user.id)
      .then(async (loadedEntries) => {
        const loadedRules = await getFinanceRecurringRules(client, user.id);
        if (!active) return;
        setEntries(loadedEntries);
        setRecurringRules(loadedRules);
        setError("");
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Não foi possível carregar os lançamentos.");
      })
      .finally(() => {
        if (active) setLoadedUserId(user.id);
      });
    return () => {
      active = false;
    };
  }, [authLoading, client, user]);

  const loading = Boolean(user && loadedUserId !== user.id);

  function applyTranscript(transcript: string) {
    const parsed = parseVoiceEntry(transcript);
    setDescription(parsed.description);
    setKind(parsed.kind);
    setStatus(parsed.status);
    setOccurredOn(parsed.occurredOn ?? localDateInputValue());
    setDueOn(parsed.dueOn ?? "");
    setRecurrenceFrequency(parsed.kind === "reserve" ? "" : parsed.recurrenceFrequency);
    setRecurrenceEndsOn("");

    const extractedFields = [
      parsed.description ? "descrição" : "",
      parsed.amountCents !== null ? "valor" : "",
      parsed.occurredOn || parsed.dueOn ? "data" : "",
    ].filter(Boolean);
    if (parsed.amountCents !== null) {
      setAmount((parsed.amountCents / 100).toFixed(2).replace(".", ","));
      setNotice(
        `Rascunho separado nos campos${extractedFields.length ? `: ${extractedFields.join(", ")}` : ""}. Revise tudo antes de salvar.`,
      );
    } else {
      setAmount("");
      setNotice("Separei a descrição, mas não identifiquei um valor com segurança. Confira e preencha o campo de valor.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !user) return;
    setError("");
    setNotice("");

    const amountCents = parseAmountToCents(amount);
    if (amountCents === null) {
      setError("Informe um valor válido, maior que zero, com até duas casas decimais.");
      return;
    }
    if (recurrenceFrequency && kind === "reserve") {
      setError("Reservas virtuais não podem ser recorrentes.");
      return;
    }
    if (recurrenceFrequency && recurrenceEndsOn && recurrenceEndsOn < occurredOn) {
      setError("A data final da recorrência deve ser igual ou posterior à primeira ocorrência.");
      return;
    }

    setSaving(true);
    try {
      const draft = {
        kind,
        description: description.trim(),
        amount_cents: amountCents,
        occurred_on: occurredOn,
        due_on: dueOn || null,
        status,
        account_label: accountLabel.trim() || null,
      };
      if (editingEntryId) {
        await updateFinanceEntry(client, user.id, editingEntryId, draft);
      } else if (recurrenceFrequency) {
        await createRecurringFinanceEntry(client, draft, recurrenceFrequency, recurrenceEndsOn || null);
      } else {
        await createFinanceEntry(client, user.id, draft);
      }
      setDescription("");
      setAmount("");
      setOccurredOn(localDateInputValue());
      setDueOn("");
      setAccountLabel("");
      setKind("expense");
      setStatus("pending");
      setRecurrenceFrequency("");
      setRecurrenceEndsOn("");
      setEditingEntryId(null);
      setNotice(
        editingEntryId
          ? "Lançamento atualizado. A edição afeta somente esta ocorrência."
          : recurrenceFrequency
            ? "Lançamento e recorrência salvos. As próximas ocorrências serão criadas quando vencerem."
            : "Lançamento salvo.",
      );
      await refreshEntries();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível salvar o lançamento.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(entry: FinanceEntry) {
    if (!client || !user) return;
    const nextStatus: FinanceStatus = entry.kind === "income"
      ? (entry.status === "received" ? "pending" : "received")
      : entry.kind === "expense"
        ? (entry.status === "paid" ? "pending" : "paid")
        : (entry.status === "active" ? "released" : "active");

    setBusyEntryId(entry.id);
    setError("");
    try {
      await updateFinanceEntryStatus(client, user.id, entry.id, nextStatus);
      await refreshEntries();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível atualizar o lançamento.");
    } finally {
      setBusyEntryId("");
    }
  }

  async function removeEntry(entry: FinanceEntry) {
    if (!client || !user || !window.confirm(`Excluir "${entry.description}"?`)) return;
    setBusyEntryId(entry.id);
    setError("");
    try {
      await deleteFinanceEntry(client, user.id, entry.id);
      if (editingEntryId === entry.id) cancelEdit();
      await refreshEntries();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível excluir o lançamento.");
    } finally {
      setBusyEntryId("");
    }
  }

  async function stopRecurrence(rule: FinanceRecurringRule) {
    if (!client || !user) return;
    if (!window.confirm("Encerrar esta recorrência? Os lançamentos já criados serão mantidos.")) return;
    setBusyRuleId(rule.id);
    setError("");
    try {
      await stopFinanceRecurringRule(client, user.id, rule.id);
      await refreshEntries();
      setNotice("Recorrência encerrada. Os lançamentos anteriores foram mantidos.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível encerrar a recorrência.");
    } finally {
      setBusyRuleId("");
    }
  }

  function editEntry(entry: FinanceEntry) {
    setEditingEntryId(entry.id);
    setKind(entry.kind);
    setDescription(entry.description);
    setAmount(formatCentsForInput(entry.amount_cents));
    setOccurredOn(entry.occurred_on);
    setDueOn(entry.due_on ?? "");
    setStatus(entry.status);
    setAccountLabel(entry.account_label ?? "");
    setRecurrenceFrequency("");
    setRecurrenceEndsOn("");
    setNotice("");
    setError("");
  }

  function cancelEdit() {
    setEditingEntryId(null);
    setKind("expense");
    setDescription("");
    setAmount("");
    setOccurredOn(localDateInputValue());
    setDueOn("");
    setStatus("pending");
    setAccountLabel("");
    setRecurrenceFrequency("");
    setRecurrenceEndsOn("");
    setNotice("");
    setError("");
  }

  const activeRecurringRules = recurringRules.filter((rule) => rule.is_active);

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
      <FinanceHeader active="entries" />
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 pt-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:px-8">
        <section>
          <p className="section-eyebrow">MEU BOLSO</p>
          <h1 className="mt-1 text-3xl tracking-tight">{editingEntryId ? "Editar lançamento" : "Novo lançamento"}</h1>
          <p className="mt-2 text-sm leading-6 text-stone-400">
            Registre uma receita, despesa ou reserva virtual. Reservas não movimentam dinheiro.
          </p>

          <form onSubmit={submit} className="mt-5 space-y-4 rounded-[24px] border border-[#292433] bg-[#0f0d15] p-5 sm:p-6">
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Tipo de lançamento">
              {(["expense", "income", "reserve"] as const).map((entryKind) => (
                <button
                  type="button"
                  key={entryKind}
                  aria-pressed={kind === entryKind}
                  onClick={() => {
                    setKind(entryKind);
                    setStatus(entryKind === "reserve" ? "active" : "pending");
                    if (entryKind === "reserve") {
                      setRecurrenceFrequency("");
                      setRecurrenceEndsOn("");
                    }
                  }}
                  className={`min-h-10 rounded-xl px-2 text-xs font-semibold sm:text-sm ${kind === entryKind ? "bg-[#4de0ff] text-[#08070c]" : "bg-white/5 text-stone-400 hover:bg-white/10"}`}
                >
                  {kindLabel(entryKind)}
                </button>
              ))}
            </div>

            <div className="rounded-2xl border border-[#292433] p-3">
              <p className="mb-2 text-xs font-semibold text-stone-300">Ditado por voz</p>
              <VoiceInput
                onTranscript={applyTranscript}
                disabled={saving}
                buttonLabel="Ditar lançamento"
                listeningLabel="Parar ditado"
              />
              <p className="mt-2 text-[11px] leading-5 text-stone-500">
                A transcrição é feita pelo navegador e pode ser processada online. O app não envia nem armazena áudio.
                Descrição, valor e data são sugeridos em campos separados; confira tudo antes de salvar.
              </p>
            </div>

            <label className="field-label">
              Descrição
              <input
                required
                maxLength={160}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="text-field"
                placeholder={kind === "income" ? "Ex.: pagamento do estágio" : kind === "reserve" ? "Ex.: reserva para emergência" : "Ex.: conta de luz"}
              />
            </label>

            <label className="field-label">
              Valor (R$)
              <input
                required
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="text-field"
                placeholder="0,00"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field-label">
                {kind === "income" ? "Data do recebimento/trabalho" : kind === "reserve" ? "Data da reserva" : "Data da despesa"}
                <input
                  type="date"
                  required
                  value={occurredOn}
                  onChange={(event) => setOccurredOn(event.target.value)}
                  className="text-field"
                />
              </label>
              {kind !== "reserve" && (
                <label className="field-label">
                  {kind === "income" ? "Recebimento previsto (opcional)" : "Vencimento (opcional)"}
                  <input
                    type="date"
                    value={dueOn}
                    onChange={(event) => setDueOn(event.target.value)}
                    className="text-field"
                  />
                </label>
              )}
            </div>

            {kind !== "reserve" && !editingEntryId && (
              <div className="space-y-3 rounded-2xl border border-[#292433] p-4">
                <label className="field-label">
                  Repetição
                  <select
                    value={recurrenceFrequency}
                    onChange={(event) => setRecurrenceFrequency(event.target.value as FinanceRecurrenceFrequency | "")}
                    className="text-field"
                  >
                    <option value="">Não se repete</option>
                    <option value="weekly">Toda semana</option>
                    <option value="monthly">Todo mês</option>
                    <option value="yearly">Todo ano</option>
                  </select>
                </label>
                {recurrenceFrequency && (
                  <>
                    <label className="field-label">
                      Repetir até (opcional)
                      <input
                        type="date"
                        min={occurredOn}
                        value={recurrenceEndsOn}
                        onChange={(event) => setRecurrenceEndsOn(event.target.value)}
                        className="text-field"
                      />
                    </label>
                    <p className="text-xs leading-5 text-stone-500">
                      Sem data final, a recorrência termina após 3 anos da primeira ocorrência. As ocorrências são criadas quando vencem, ao abrir o Meu Bolso.
                    </p>
                  </>
                )}
              </div>
            )}
            {editingEntryId && entries.find((entry) => entry.id === editingEntryId)?.recurring_rule_id && (
              <p className="rounded-xl bg-white/[0.03] px-3 py-2 text-xs leading-5 text-stone-400">
                Você está editando somente esta ocorrência; as próximas continuam usando os dados originais da recorrência.
              </p>
            )}

            <label className="field-label">
              Situação
              <select value={status} onChange={(event) => setStatus(event.target.value as FinanceStatus)} className="text-field">
                {kind === "income" ? (
                  <>
                    <option value="pending">Pendente — ainda não recebido</option>
                    <option value="received">Recebido</option>
                  </>
                ) : kind === "expense" ? (
                  <>
                    <option value="pending">Pendente</option>
                    <option value="paid">Pago</option>
                  </>
                ) : (
                  <>
                    <option value="active">Reservado</option>
                    <option value="released">Liberado</option>
                  </>
                )}
              </select>
            </label>

            <label className="field-label">
              Etiqueta de conta financeira (opcional)
              <input
                maxLength={80}
                value={accountLabel}
                onChange={(event) => setAccountLabel(event.target.value)}
                className="text-field"
                placeholder="Ex.: conta principal"
              />
            </label>

            {notice && <p role="status" className="rounded-xl bg-emerald-950/50 px-3 py-2 text-sm text-emerald-200">{notice}</p>}
            {error && <p role="alert" className="rounded-xl bg-rose-950/60 px-3 py-2 text-sm text-rose-200">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="font-display min-h-12 w-full rounded-full bg-[#4de0ff] px-5 text-sm text-[#08070c] hover:bg-[#a88bff] disabled:opacity-60"
            >
              {saving ? "Salvando..." : editingEntryId ? "Salvar alterações" : "Revisar e salvar lançamento"}
            </button>
            {editingEntryId && (
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className="min-h-10 w-full rounded-full px-4 text-sm text-stone-400 hover:bg-white/5"
              >
                Cancelar edição
              </button>
            )}
          </form>
        </section>

        <section>
          <p className="section-eyebrow">HISTÓRICO</p>
          <h2 className="mt-1 text-3xl tracking-tight">Lançamentos</h2>
          <p className="mt-2 text-sm leading-6 text-stone-400">
            Receitas pendentes ficam separadas das recebidas; só recebimentos confirmados entram no resumo.
          </p>
          {activeRecurringRules.length > 0 && (
            <section className="mt-5 rounded-[22px] border border-[#292433] bg-[#0f0d15] p-4">
              <h3 className="text-sm font-semibold">Recorrências ativas</h3>
              <ul className="mt-3 space-y-2">
                {activeRecurringRules.map((rule) => (
                  <li key={rule.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/[0.03] p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{rule.description}</p>
                      <p className="mt-1 text-xs text-stone-500">
                        {kindLabel(rule.kind)} · {frequencyLabel(rule.frequency)} · {formatMoney(rule.amount_cents)} · até {new Date(`${rule.ends_on}T12:00:00`).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyRuleId === rule.id}
                      onClick={() => void stopRecurrence(rule)}
                      className="min-h-9 rounded-full bg-white/5 px-3 text-xs text-amber-200 hover:bg-white/10 disabled:opacity-50"
                    >
                      {busyRuleId === rule.id ? "Encerrando..." : "Encerrar"}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {error && <p role="alert" className="mt-4 rounded-xl bg-rose-950/60 px-3 py-2 text-sm text-rose-200">{error}</p>}
          {loading ? (
            <div className="mt-5 h-48 animate-pulse rounded-3xl bg-white/5" />
          ) : entries.length === 0 ? (
            <div className="mt-5 rounded-[24px] border border-dashed border-[#292433] p-6 text-center text-sm text-stone-400">
              Seus lançamentos aparecerão aqui.
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {entries.map((entry) => (
                <li key={entry.id} className="rounded-[20px] border border-[#292433] bg-[#0f0d15] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-medium">{entry.description}</p>
                      <p className="mt-1 text-xs text-stone-500">
                        {kindLabel(entry.kind)} · {statusLabel(entry.status)}
                        {entry.recurring_rule_id && ` · Recorrência ${frequencyLabel(entry.recurrence_frequency)}`}
                        {entry.recurring_rule_id && entry.recurrence_active === false && " encerrada"}
                      </p>
                    </div>
                    <p className={`shrink-0 font-semibold ${entry.kind === "income" ? "text-emerald-300" : entry.kind === "expense" ? "text-rose-300" : "text-[#ffad67]"}`}>
                      {formatMoney(entry.amount_cents)}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-stone-500">
                      {new Date(`${entry.occurred_on}T12:00:00`).toLocaleDateString("pt-BR")}
                      {entry.due_on ? ` · Previsto/vencimento ${new Date(`${entry.due_on}T12:00:00`).toLocaleDateString("pt-BR")}` : ""}
                      {entry.account_label ? ` · ${entry.account_label}` : ""}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyEntryId === entry.id}
                        onClick={() => editEntry(entry)}
                        className="min-h-9 rounded-full bg-white/5 px-3 text-xs text-stone-300 hover:bg-white/10 disabled:opacity-50"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        disabled={busyEntryId === entry.id}
                        onClick={() => void changeStatus(entry)}
                        className="min-h-9 rounded-full bg-white/5 px-3 text-xs text-[#4de0ff] hover:bg-white/10 disabled:opacity-50"
                      >
                        {statusActionLabel(entry)}
                      </button>
                      <button
                        type="button"
                        aria-label={`Excluir ${entry.description}`}
                        disabled={busyEntryId === entry.id}
                        onClick={() => void removeEntry(entry)}
                        className="grid min-h-9 w-9 place-items-center rounded-full bg-white/5 text-rose-300 hover:bg-rose-950/50 disabled:opacity-50"
                      >
                        <Trash size={15} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function statusActionLabel(entry: FinanceEntry) {
  if (entry.kind === "income") return entry.status === "received" ? "Marcar pendente" : "Marcar recebido";
  if (entry.kind === "expense") return entry.status === "paid" ? "Marcar pendente" : "Marcar pago";
  return entry.status === "active" ? "Liberar reserva" : "Reservar novamente";
}

function frequencyLabel(frequency: FinanceRecurrenceFrequency | null | undefined) {
  if (frequency === "weekly") return "semanal";
  if (frequency === "yearly") return "anual";
  return "mensal";
}
