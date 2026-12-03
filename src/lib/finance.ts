import type { SupabaseClient } from "@supabase/supabase-js";

export type FinanceKind = "income" | "expense" | "reserve";
export type FinanceStatus = "pending" | "received" | "paid" | "active" | "released";
export type FinanceRecurrenceFrequency = "weekly" | "monthly" | "yearly";

export type FinanceEntry = {
  id: string;
  user_id: string;
  kind: FinanceKind;
  description: string;
  amount_cents: number;
  occurred_on: string;
  due_on: string | null;
  status: FinanceStatus;
  account_label: string | null;
  recurring_rule_id: string | null;
  recurrence_on: string | null;
  recurrence_active?: boolean | null;
  recurrence_frequency?: FinanceRecurrenceFrequency | null;
  created_at: string;
  updated_at: string;
};

export type FinanceEntryDraft = Pick<
  FinanceEntry,
  "kind" | "description" | "amount_cents" | "occurred_on" | "due_on" | "status" | "account_label"
>;

export type FinanceRecurringRule = {
  id: string;
  kind: "income" | "expense";
  description: string;
  amount_cents: number;
  frequency: FinanceRecurrenceFrequency;
  anchor_on: string;
  ends_on: string;
  is_active: boolean;
};

export async function getFinanceEntries(client: SupabaseClient, userId: string) {
  const { error: generationError } = await client.rpc("generate_due_finance_entries", {
    p_through_date: localDateInputValue(),
  });
  if (generationError) throw new Error(`Não foi possível gerar as ocorrências recorrentes: ${generationError.message}`);

  const [entriesResult, rulesResult] = await Promise.all([
    client
      .from("finance_entries")
      .select("*")
      .eq("user_id", userId)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
    client
      .from("finance_recurring_rules")
      .select("id, is_active, frequency")
      .eq("user_id", userId),
  ]);

  if (entriesResult.error) throw new Error(`Não foi possível carregar os lançamentos: ${entriesResult.error.message}`);
  if (rulesResult.error) throw new Error(`Não foi possível carregar as recorrências: ${rulesResult.error.message}`);

  const ruleById = new Map(rulesResult.data.map((rule) => [rule.id, rule]));
  return (entriesResult.data as FinanceEntry[]).map((entry) => ({
    ...entry,
    recurrence_active: entry.recurring_rule_id ? ruleById.get(entry.recurring_rule_id)?.is_active ?? false : null,
    recurrence_frequency: entry.recurring_rule_id
      ? ruleById.get(entry.recurring_rule_id)?.frequency as FinanceRecurrenceFrequency | undefined ?? null
      : null,
  }));
}

export async function createFinanceEntry(
  client: SupabaseClient,
  userId: string,
  draft: FinanceEntryDraft,
) {
  const now = new Date().toISOString();
  const { data, error } = await client
    .from("finance_entries")
    .insert({ ...draft, user_id: userId, updated_at: now })
    .select("*")
    .single();

  if (error) throw new Error(`Não foi possível salvar o lançamento: ${error.message}`);
  return data as FinanceEntry;
}

export async function createRecurringFinanceEntry(
  client: SupabaseClient,
  draft: FinanceEntryDraft,
  frequency: FinanceRecurrenceFrequency,
  endsOn: string | null,
) {
  const { data, error } = await client.rpc("create_recurring_finance_entry", {
    p_kind: draft.kind,
    p_description: draft.description,
    p_amount_cents: draft.amount_cents,
    p_occurred_on: draft.occurred_on,
    p_due_on: draft.due_on,
    p_status: draft.status,
    p_account_label: draft.account_label,
    p_frequency: frequency,
    p_ends_on: endsOn,
  });

  if (error) throw new Error(`Não foi possível criar a recorrência: ${error.message}`);
  if (typeof data !== "string") throw new Error("O Supabase não confirmou a criação da recorrência.");
  return data;
}

export async function getFinanceRecurringRules(client: SupabaseClient, userId: string) {
  const { data, error } = await client
    .from("finance_recurring_rules")
    .select("id, kind, description, amount_cents, frequency, anchor_on, ends_on, is_active")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Não foi possível carregar as regras de recorrência: ${error.message}`);
  return data as FinanceRecurringRule[];
}

export async function stopFinanceRecurringRule(
  client: SupabaseClient,
  userId: string,
  ruleId: string,
) {
  const { data, error } = await client
    .from("finance_recurring_rules")
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("id", ruleId)
    .eq("is_active", true)
    .select("id")
    .maybeSingle();

  if (error) throw new Error(`Não foi possível encerrar a recorrência: ${error.message}`);
  if (!data) throw new Error("Esta recorrência já foi encerrada ou não foi encontrada.");
}

export async function updateFinanceEntry(
  client: SupabaseClient,
  userId: string,
  id: string,
  draft: FinanceEntryDraft,
) {
  const { data, error } = await client
    .from("finance_entries")
    .update({ ...draft, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("id", id)
    .select("id")
    .single();

  if (error) throw new Error(`Não foi possível editar o lançamento: ${error.message}`);
  if (!data) throw new Error("O lançamento não foi encontrado para edição.");
}

export async function updateFinanceEntryStatus(
  client: SupabaseClient,
  userId: string,
  id: string,
  status: FinanceStatus,
) {
  const { data, error } = await client
    .from("finance_entries")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("id", id)
    .select("id")
    .single();

  if (error) throw new Error(`Não foi possível atualizar o lançamento: ${error.message}`);
  if (!data) throw new Error("O lançamento não foi encontrado para atualização.");
}

export async function deleteFinanceEntry(client: SupabaseClient, userId: string, id: string) {
  const { data, error } = await client
    .from("finance_entries")
    .delete()
    .eq("user_id", userId)
    .eq("id", id)
    .select("id")
    .single();

  if (error) throw new Error(`Não foi possível excluir o lançamento: ${error.message}`);
  if (!data) throw new Error("O lançamento não foi encontrado para exclusão.");
}

export function formatMoney(cents: number | bigint) {
  const value = typeof cents === "bigint" ? cents : BigInt(cents);
  const negative = value < BigInt(0);
  const absolute = negative ? -value : value;
  const whole = absolute / BigInt(100);
  const fraction = String(absolute % BigInt(100)).padStart(2, "0");
  const formattedWhole = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(whole);
  return `${negative ? "-" : ""}${formattedWhole},${fraction}`;
}

export function formatCentsForInput(cents: number) {
  const value = BigInt(cents);
  return `${value / BigInt(100)},${String(value % BigInt(100)).padStart(2, "0")}`;
}

export function localDateInputValue(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

export function parseAmountToCents(value: string) {
  const normalized = value.trim().replace(/\s/g, "");
  if (!normalized) return null;

  let decimalValue: string;
  if (normalized.includes(",")) {
    decimalValue = normalized.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(normalized)) {
    decimalValue = normalized.replace(/\./g, "");
  } else {
    decimalValue = normalized;
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(decimalValue)) return null;
  const [wholePart, fractionPart = ""] = decimalValue.split(".");
  const cents = Number(wholePart) * 100 + Number(fractionPart.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents <= 0) return null;
  return cents;
}

const monthNumbers: Record<string, number> = {
  janeiro: 1, jan: 1, fevereiro: 2, fev: 2, marco: 3, mar: 3, abril: 4, abr: 4,
  maio: 5, mai: 5, junho: 6, jun: 6, julho: 7, jul: 7, agosto: 8, ago: 8,
  setembro: 9, set: 9, outubro: 10, out: 10, novembro: 11, nov: 11,
  dezembro: 12, dez: 12,
};

function normalizeVoiceText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function validDate(year: number, month: number, day: number) {
  const date = new Date(year, month - 1, day, 12);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return localDateInputValue(date);
}

function findVoiceDate(transcript: string, referenceDate: Date, calendarReferenceDate = referenceDate) {
  const relative = /\b(hoje|ontem|amanh[ãa])\b/i.exec(transcript);
  if (relative?.index !== undefined) {
    const date = new Date(referenceDate);
    date.setHours(12, 0, 0, 0);
    const word = normalizeVoiceText(relative[1]);
    date.setDate(date.getDate() + (word === "ontem" ? -1 : word.startsWith("amanh") ? 1 : 0));
    return { value: localDateInputValue(date), raw: relative[0], index: relative.index };
  }

  const iso = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(transcript);
  if (iso?.index !== undefined) {
    const value = validDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
    if (value) return { value, raw: iso[0], index: iso.index };
  }

  const numeric = /\b(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?\b/.exec(transcript);
  if (numeric?.index !== undefined) {
    const yearText = numeric[3];
    const year = yearText ? Number(yearText) + (yearText.length === 2 ? 2000 : 0) : calendarReferenceDate.getFullYear();
    const value = validDate(year, Number(numeric[2]), Number(numeric[1]));
    if (value) return { value, raw: numeric[0], index: numeric.index };
  }

  const normalized = normalizeVoiceText(transcript);
  const monthPattern = Object.keys(monthNumbers).join("|");
  const withMonth = new RegExp(
    `\\b(?:dia\\s+)?(primeiro|1º|1o|\\d{1,2})\\s+de\\s+(${monthPattern})(?:\\s+de\\s+(\\d{4}))?\\b`,
    "i",
  ).exec(normalized);
  if (withMonth?.index !== undefined) {
    const day = normalizeVoiceText(withMonth[1]).startsWith("primeiro") ? 1 : Number.parseInt(withMonth[1], 10);
    const month = monthNumbers[withMonth[2]];
    const year = Number(withMonth[3] ?? calendarReferenceDate.getFullYear());
    const value = validDate(year, month, day);
    if (value) return { value, raw: transcript.slice(withMonth.index, withMonth.index + withMonth[0].length), index: withMonth.index };
  }

  const dayOnly = /\bdia\s+(primeiro|1º|1o|\d{1,2})(?=\s|$|[,.!?;:])/i.exec(normalized);
  if (dayOnly?.index !== undefined) {
    const day = normalizeVoiceText(dayOnly[1]).startsWith("primeiro") ? 1 : Number.parseInt(dayOnly[1], 10);
    let year = calendarReferenceDate.getFullYear();
    let month = calendarReferenceDate.getMonth() + 1;
    let value = validDate(year, month, day);
    if (!value) {
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
      value = validDate(year, month, day);
    }
    if (value) {
      return {
        value,
        raw: transcript.slice(dayOnly.index, dayOnly.index + dayOnly[0].length),
        index: dayOnly.index,
      };
    }
  }

  return null;
}

const numberWords: Record<string, number> = {
  zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6,
  sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14,
  catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19,
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70,
  oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300,
  quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700,
  oitocentos: 800, novecentos: 900,
};

function parsePortugueseIntegerWords(value: string) {
  let total = 0;
  let group = 0;
  const tokens = normalizeVoiceText(value).split(/\s+/).filter((token) => token && token !== "e");
  if (tokens.length === 0) return null;

  for (const token of tokens) {
    if (token === "mil") {
      total += (group || 1) * 1000;
      group = 0;
    } else if (token === "milhao" || token === "milhoes") {
      total += (group || 1) * 1_000_000;
      group = 0;
    } else if (numberWords[token] !== undefined) {
      group += numberWords[token];
    } else {
      return null;
    }
  }

  const result = total + group;
  return Number.isSafeInteger(result) ? result : null;
}

function findVoiceAmount(transcript: string) {
  const normalized = normalizeVoiceText(transcript);
  const patterns = [
    /\br\$\s*(\d[\d.]*(?:,\d{1,2})?)(?:\s*(mil|milh(?:ao|oes)))?\s*(?:reais?)?/i,
    /\b(\d[\d.]*(?:,\d{1,2})?)(?:\s*(mil|milh(?:ao|oes)))?\s+reais?\b/i,
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(normalized);
    if (!match?.[1]) continue;
    const unit = match[2] ?? "";
    const multiplier = unit === "mil" ? 1000 : unit.startsWith("milh") ? 1_000_000 : 1;
    const parsed = parseAmountToCents(match[1]);
    const centsPattern = /\s+e\s+(\d{1,2})\s+centavos?\b/i.exec(normalized.slice(match.index + match[0].length));
    const cents = centsPattern ? Number(centsPattern[1]) : 0;
    if (parsed !== null && Number.isSafeInteger(parsed * multiplier + cents)) {
      return {
        value: parsed * multiplier + cents,
        rawLength: match[0].length + (centsPattern?.[0].length ?? 0),
        index: match.index,
      };
    }
  }

  const wordsPattern = new RegExp(
    `\\b((?:(?:${Object.keys(numberWords).join("|")}|mil|milh(?:ao|oes))(?:\\s+(?:e\\s+)?(?:${Object.keys(numberWords).join("|")}|mil|milh(?:ao|oes))){0,7}))\\s+reais?\\b`,
    "i",
  );
  const words = wordsPattern.exec(normalized);
  if (words?.index !== undefined) {
    const whole = parsePortugueseIntegerWords(words[1]);
    if (whole !== null) {
      const centsPattern = /\s+e\s+([\w]+)\s+centavos?\b/i.exec(normalized.slice(words.index + words[0].length));
      const cents = centsPattern
        ? (/^\d+$/.test(centsPattern[1]) ? Number(centsPattern[1]) : parsePortugueseIntegerWords(centsPattern[1]))
        : 0;
      const rawLength = words[0].length + (centsPattern?.[0].length ?? 0);
      const amountCents = whole * 100 + (cents !== null && cents >= 0 && cents < 100 ? cents : 0);
      if (!Number.isSafeInteger(amountCents)) return null;
      return {
        value: amountCents,
        rawLength,
        index: words.index,
      };
    }
  }

  if (/\b(?:valor|salario|recebi|ganhei|paguei|gastei|despesa|receita)\b/.test(normalized)) {
    const bare = /\b\d[\d.]*(?:,\d{1,2})?\b/.exec(normalized);
    if (bare?.index !== undefined) {
      const parsed = parseAmountToCents(bare[0]);
      if (parsed !== null) return { value: parsed, rawLength: bare[0].length, index: bare.index };
    }
  }

  return null;
}

function detectVoiceRecurrence(transcript: string): FinanceRecurrenceFrequency | "" {
  const lower = normalizeVoiceText(transcript);
  if (/\b(semanalmente|toda semana|todo semana|a cada semana)\b/.test(lower)) return "weekly";
  if (/\b(anualmente|todo ano|a cada ano)\b/.test(lower)) return "yearly";
  if (/\b(mensalmente|todo mes|a cada mes)\b/.test(lower) || /\btodo dia\s+(?:primeiro|1º|1o|\d{1,2})(?=\s|$|[,.!?;:])/.test(lower)) return "monthly";
  return "";
}

function blankRange(value: string, index: number, length: number) {
  return `${value.slice(0, index)}${" ".repeat(length)}${value.slice(index + length)}`;
}

export function parseVoiceEntry(transcript: string, referenceDate = new Date()) {
  const lower = normalizeVoiceText(transcript);
  const kind: FinanceKind = /\b(reserva|reservar|reservei|reservado|reservada|guardar|guardei|separei|separar)\b/.test(lower)
    ? "reserve"
    : /\b(recebi|recebido|recebo|recebe|receber|receberei|ganhei|salario|renda|receita)\b/.test(lower)
      ? "income"
      : "expense";
  const status: FinanceStatus = kind === "income"
    ? (/\b(recebi|recebido|ganhei)\b/.test(lower) ? "received" : "pending")
    : kind === "reserve"
      ? "active"
      : (/\b(paguei|pago|paga|gastei)\b/.test(lower) ? "paid" : "pending");

  const dateMatches: Array<{ value: string; raw: string; index: number; isDueDate: boolean }> = [];
  let textWithoutDates = transcript;
  for (let index = 0; index < 2; index += 1) {
    const priorOccurrenceDate = dateMatches.find((dateMatch) => !dateMatch.isDueDate)?.value;
    const calendarReferenceDate = priorOccurrenceDate
      ? new Date(`${priorOccurrenceDate}T12:00:00`)
      : referenceDate;
    const dateMatch = findVoiceDate(textWithoutDates, referenceDate, calendarReferenceDate);
    if (!dateMatch) break;
    const duePrefix = normalizeVoiceText(
      textWithoutDates.slice(Math.max(0, dateMatch.index - 24), dateMatch.index),
    );
    dateMatches.push({
      ...dateMatch,
      isDueDate: /\b(?:vence|vencimento|vencer|ate|prazo)\s*(?:(?:no|dia)\s*)?$/.test(duePrefix),
    });
    textWithoutDates = blankRange(textWithoutDates, dateMatch.index, dateMatch.raw.length);
  }
  const amountMatch = findVoiceAmount(textWithoutDates);

  let description = transcript;
  dateMatches.forEach((dateMatch) => {
    description = blankRange(description, dateMatch.index, dateMatch.raw.length);
  });
  if (amountMatch) description = blankRange(description, amountMatch.index, amountMatch.rawLength);
  description = description
    .replace(/\b(?:todo|toda|a cada)\s+(?:dia|semana|m[eê]s|ano)\b/gi, " ")
    .replace(/\b(?:semanalmente|mensalmente|anualmente)\b/gi, " ")
    .replace(/\b(?:todo|toda)\b/gi, " ")
    .replace(/\b(?:recebi|recebido|recebo|recebe|receber|receberei|ganhei|ganhar|paguei|pagar|pago|paga|gastei|gastar|comprei|comprar|reservei|reservar|reservado|reservada|separei|separar|guardar|guardei|vence|vencimento|prazo|valor|total|despesa|receita|lançamento|lancamento)\b/gi, " ")
    .replace(/[,.!?;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:(?:no|na|nos|nas|de|do|da|dos|das|para|por|em|a|o|um|uma)\s+)+/i, "")
    .replace(/\s+(?:(?:de|do|da|dos|das|no|na|em|para|por))$/i, "")
    .trim();

  if (/^(?:de|do|da|dos|das|no|na|nos|nas|em|para|por)$/i.test(description)) description = "";
  if (!description) description = kind === "income" ? "Receita" : kind === "reserve" ? "Reserva" : "Despesa";
  return {
    kind,
    status,
    description,
    amountCents: amountMatch?.value ?? null,
    occurredOn: dateMatches.find((dateMatch) => !dateMatch.isDueDate)?.value ?? null,
    dueOn: dateMatches.find((dateMatch) => dateMatch.isDueDate)?.value ?? null,
    recurrenceFrequency: detectVoiceRecurrence(transcript),
  };
}

export function statusLabel(status: FinanceStatus) {
  switch (status) {
    case "received": return "Recebido";
    case "paid": return "Pago";
    case "active": return "Reservado";
    case "released": return "Liberado";
    default: return "Pendente";
  }
}

export function kindLabel(kind: FinanceKind) {
  switch (kind) {
    case "income": return "Receita";
    case "expense": return "Despesa";
    case "reserve": return "Reserva virtual";
  }
}
