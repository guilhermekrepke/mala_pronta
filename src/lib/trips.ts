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

export async function getTrips(): Promise<Trip[]> {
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

export async function getTrip(id: string): Promise<Trip | undefined> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction("trips", "readonly").objectStore("trips").get(id);
    request.onsuccess = () => resolve(request.result as Trip | undefined);
    request.onerror = () => reject(request.error ?? new Error("Não foi possível carregar esta viagem."));
  });
}

export async function saveTrip(trip: Trip) {
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction("trips", "readwrite");
    transaction.objectStore("trips").put(trip);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Não foi possível salvar a viagem."));
    transaction.onabort = () => reject(transaction.error ?? new Error("O salvamento da viagem foi cancelado."));
  });
}

export async function removeTrip(id: string) {
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction("trips", "readwrite");
    transaction.objectStore("trips").delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Não foi possível excluir a viagem."));
    transaction.onabort = () => reject(transaction.error ?? new Error("A exclusão da viagem foi cancelada."));
  });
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
