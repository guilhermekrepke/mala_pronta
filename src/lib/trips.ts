import type { SupabaseClient } from "@supabase/supabase-js";

export type TripContext =
  | "beach"
  | "stay"
  | "camping"
  | "city"
  | "cold"
  | "nature";

export type ChecklistItem = {
  id: string;
  name: string;
  checked: boolean;
};

export type ChecklistCategory = {
  id: string;
  name: string;
  items: ChecklistItem[];
};

export type Trip = {
  id: string;
  name: string;
  destination: string;
  departureDate?: string;
  contexts: TripContext[];
  categories: ChecklistCategory[];
  createdAt: string;
  updatedAt: string;
};

export type TripPermission = "owner" | "read" | "edit";
export type TripListItem = Trip & { shareAccess: TripPermission };

export const contextOptions: {
  id: TripContext;
  name: string;
  description: string;
}[] = [
  { id: "beach", name: "Praia", description: "Sol, mar e descanso" },
  { id: "stay", name: "Hospedagem", description: "Hotel, casa ou pousada" },
  { id: "camping", name: "Acampamento", description: "Noite ao ar livre" },
  { id: "city", name: "Cidade", description: "Passeios e movimento" },
  { id: "cold", name: "Frio", description: "Clima mais gelado" },
  { id: "nature", name: "Natureza", description: "Trilhas e campo" },
];

const starterGroups: { name: string; items: string[] }[] = [
  {
    name: "Documentos e dinheiro",
    items: ["Documento de identidade", "Carteira", "Cartões", "Passagens e reservas"],
  },
  {
    name: "Roupas e calçados",
    items: ["Roupas íntimas", "Camisetas", "Calça ou bermuda", "Pijama", "Calçado confortável"],
  },
  {
    name: "Higiene pessoal",
    items: ["Escova de dentes", "Pasta de dentes", "Sabonete", "Desodorante", "Shampoo"],
  },
  {
    name: "Saúde",
    items: ["Medicamentos de uso contínuo", "Óculos ou lentes", "Kit básico de primeiros socorros"],
  },
  {
    name: "Eletrônicos",
    items: ["Celular", "Carregador", "Fones de ouvido"],
  },
  {
    name: "Bagagem",
    items: ["Mala ou mochila", "Identificação da bagagem", "Garrafa de água reutilizável"],
  },
  {
    name: "Banho e descanso",
    items: ["Toalha de banho", "Toalha de rosto", "Travesseiro", "Lençol", "Coberta"],
  },
];

const contextGroups: Record<TripContext, { name: string; items: string[] }> = {
  beach: {
    name: "Praia",
    items: ["Roupa de banho", "Protetor solar", "Chinelo", "Óculos de sol", "Bolsa de praia"],
  },
  stay: {
    name: "Para a hospedagem",
    items: ["Chinelo para ficar no quarto", "Fronha", "Sacola para roupa suja"],
  },
  camping: {
    name: "Acampamento",
    items: [
      "Barraca",
      "Saco de dormir",
      "Lanterna",
      "Repelente",
      "Kit para cozinhar",
    ],
  },
  city: {
    name: "Passeios na cidade",
    items: ["Mochila pequena", "Guarda-chuva", "Cartão de transporte"],
  },
  cold: {
    name: "Clima frio",
    items: ["Casaco quente", "Blusa de frio", "Meias quentes", "Cachecol"],
  },
  nature: {
    name: "Natureza e trilha",
    items: ["Tênis para caminhada", "Repelente", "Protetor solar", "Mapa ou rota da trilha"],
  },
};

export function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function makeCategory(name: string, itemNames: string[]): ChecklistCategory {
  return {
    id: createId(),
    name,
    items: itemNames.map((itemName) => ({
      id: createId(),
      name: itemName,
      checked: false,
    })),
  };
}

export function makeStarterCategories(contexts: TripContext[]) {
  const categories = starterGroups.map((group) => makeCategory(group.name, group.items));
  contexts.forEach((context) => {
    const group = contextGroups[context];
    categories.push(makeCategory(group.name, group.items));
  });
  return categories;
}

export function splitUserItems(text: string) {
  return text
    .replace(/\b(i(?:tem|tens)?\s+para\s+levar|preciso\s+levar|vou\s+levar|quero\s+levar|levar)\b/gi, "")
    .split(/[,;\n]+|\s+e\s+/i)
    .map((item) => item.trim().replace(/^[\s.-]+|[\s.]+$/g, ""))
    .filter((item) => item.length > 0);
}

const categoryKeywords: Record<string, string[]> = {
  "Roupas e calçados": ["roupa", "camiseta", "calça", "bermuda", "pijama", "sapato", "tênis", "chinelo", "meia"],
  "Higiene pessoal": ["escova", "pasta", "sabonete", "shampoo", "desodorante", "higiene", "fio dental"],
  Saúde: ["remédio", "medicamento", "óculos", "lente", "primeiros socorros", "farmácia"],
  Eletrônicos: ["celular", "carregador", "fone", "câmera", "bateria", "eletrônico", "adaptador", "tripé"],
  Bagagem: ["mala", "mochila", "garrafa de água", "identificação da bagagem"],
  "Banho e descanso": ["toalha", "travesseiro", "lençol", "coberta", "manta", "fronha"],
  "Documentos e dinheiro": ["documento", "carteira", "cartão", "passagem", "reserva", "dinheiro", "passaporte"],
};

export function findCategoryIndex(categories: ChecklistCategory[], itemName: string) {
  const normalized = itemName.toLocaleLowerCase("pt-BR");
  for (const [categoryName, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some((keyword) => normalized.includes(keyword))) {
      const index = categories.findIndex((category) => category.name === categoryName);
      if (index >= 0) return index;
    }
  }
  return -1;
}

let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase() {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("O armazenamento local não está disponível neste navegador."));
  }
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open("mala-pronta", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("trips", { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Não foi possível abrir os dados locais."));
    });
  }
  return databasePromise;
}

export async function getLocalTrips(): Promise<Trip[]> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction("trips", "readonly").objectStore("trips").getAll();
    request.onsuccess = () => {
      const trips = request.result as Trip[];
      resolve(trips.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    };
    request.onerror = () => reject(request.error ?? new Error("Não foi possível carregar as viagens."));
  });
}

export async function getTrips(client: SupabaseClient, userId: string): Promise<TripListItem[]> {
  const { data, error } = await client
    .from("trips")
    .select("id, user_id, data")
    .order("updated_at", { ascending: false });

  if (error) throw new Error(`Não foi possível carregar as viagens: ${error.message}`);

  const { data: memberships, error: membershipError } = await client
    .from("trip_memberships")
    .select("trip_id, access_level")
    .eq("user_id", userId);

  if (membershipError) throw new Error(`Não foi possível carregar as viagens compartilhadas: ${membershipError.message}`);
  const accessByTripId = new Map<string, TripPermission>(
    memberships.map((membership) => [membership.trip_id, membership.access_level as TripPermission]),
  );

  return data.map((row) => {
    const shareAccess = row.user_id === userId ? "owner" : accessByTripId.get(row.id);
    if (!shareAccess) throw new Error("Uma viagem visível não tem uma permissão válida.");
    return { ...(row.data as Trip), id: row.id, shareAccess };
  });
}

export async function getTrip(client: SupabaseClient, id: string): Promise<Trip | undefined> {
  const { data, error } = await client
    .from("trips")
    .select("id, data")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Não foi possível carregar esta viagem: ${error.message}`);
  return data ? { ...(data.data as Trip), id: data.id } : undefined;
}

export async function getTripPermission(
  client: SupabaseClient,
  userId: string,
  id: string,
): Promise<TripPermission | null> {
  const { data: trip, error: tripError } = await client
    .from("trips")
    .select("user_id")
    .eq("id", id)
    .maybeSingle();

  if (tripError) throw new Error(`Não foi possível verificar o acesso à viagem: ${tripError.message}`);
  if (!trip) return null;
  if (trip.user_id === userId) return "owner";

  const { data: membership, error: membershipError } = await client
    .from("trip_memberships")
    .select("access_level")
    .eq("trip_id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (membershipError) throw new Error(`Não foi possível verificar sua permissão: ${membershipError.message}`);
  return membership?.access_level === "read" || membership?.access_level === "edit"
    ? membership.access_level
    : null;
}

export async function saveTrip(
  client: SupabaseClient,
  userId: string,
  trip: Trip,
  expectedUpdatedAt?: string,
) {
  const { data: existingTrip, error: lookupError } = await client
    .from("trips")
    .select("id")
    .eq("id", trip.id)
    .maybeSingle();

  if (lookupError) throw new Error(`Não foi possível verificar a viagem: ${lookupError.message}`);

  if (existingTrip) {
    let updateQuery = client
      .from("trips")
      .update({ data: trip, updated_at: trip.updatedAt })
      .eq("id", trip.id);
    if (expectedUpdatedAt) updateQuery = updateQuery.eq("updated_at", expectedUpdatedAt);
    const { data: updatedTrip, error } = await updateQuery.select("id").maybeSingle();
    if (error) throw new Error(`Não foi possível salvar a viagem: ${error.message}`);
    if (!updatedTrip) {
      throw new Error("Conflito: esta viagem foi alterada por outra pessoa. Recarregue o checklist antes de continuar.");
    }
    return;
  }

  const { error } = await client.from("trips").insert({
    id: trip.id,
    user_id: userId,
    data: trip,
    updated_at: trip.updatedAt,
  });
  if (error) throw new Error(`Não foi possível salvar a viagem: ${error.message}`);
}

export async function removeTrip(client: SupabaseClient, id: string) {
  const { error } = await client.from("trips").delete().eq("id", id).select("id").single();
  if (error) throw new Error(`Não foi possível excluir a viagem: ${error.message}`);
}

export function getTripProgress(trip: Trip) {
  const allItems = trip.categories.flatMap((category) => category.items);
  const completed = allItems.filter((item) => item.checked).length;
  return { completed, total: allItems.length, percent: allItems.length ? Math.round((completed / allItems.length) * 100) : 0 };
}

export function formatTripDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(new Date(date));
}

export function getCountdownDays(date?: string) {
  if (!date) return null;
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return null;
  const target = Date.UTC(year, month - 1, day);
  const today = new Date();
  const currentDay = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target - currentDay) / 86_400_000);
}

export function formatCountdown(days: number | null) {
  if (days === null) return "Data da viagem não definida";
  if (days < 0) return `Viagem iniciada há ${Math.abs(days)} ${Math.abs(days) === 1 ? "dia" : "dias"}`;
  if (days === 0) return "É hoje";
  return `Faltam ${days} ${days === 1 ? "dia" : "dias"}`;
}
