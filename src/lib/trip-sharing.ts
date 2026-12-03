import type { SupabaseClient } from "@supabase/supabase-js";

export type TripShareAccess = "read" | "edit";

export type TripShareLink = {
  token: string;
  access_level: TripShareAccess;
  created_at: string;
  revoked_at: string | null;
};

export type TripMember = {
  user_id: string;
  email: string | null;
  access_level: TripShareAccess;
  created_at: string;
};

export type TripSharePreview = {
  trip_id: string;
  trip_name: string;
  access_level: TripShareAccess;
  owner_user_id: string;
};

export async function listTripShareLinks(client: SupabaseClient, tripId: string) {
  const { data, error } = await client
    .from("trip_share_links")
    .select("token, access_level, created_at, revoked_at")
    .eq("trip_id", tripId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Não foi possível carregar os links: ${error.message}`);
  return data as TripShareLink[];
}

export async function listTripMembers(client: SupabaseClient, tripId: string) {
  const { data, error } = await client.rpc("list_trip_members", { p_trip_id: tripId });
  if (error) throw new Error(`Não foi possível carregar as pessoas convidadas: ${error.message}`);
  return data as TripMember[];
}

export async function createTripShareLink(
  client: SupabaseClient,
  tripId: string,
  accessLevel: TripShareAccess,
) {
  const { data, error } = await client.rpc("create_trip_share_link", {
    p_trip_id: tripId,
    p_access_level: accessLevel,
  });
  if (error) throw new Error(`Não foi possível criar o link: ${error.message}`);
  if (typeof data !== "string") throw new Error("O Supabase não retornou o link de compartilhamento.");
  return data;
}

export async function revokeTripShareLink(client: SupabaseClient, token: string) {
  const { error } = await client.rpc("revoke_trip_share_link", { p_token: token });
  if (error) throw new Error(`Não foi possível revogar o link: ${error.message}`);
}

export async function updateTripMemberAccess(
  client: SupabaseClient,
  tripId: string,
  userId: string,
  accessLevel: TripShareAccess,
) {
  const { error } = await client.rpc("update_trip_member_access", {
    p_trip_id: tripId,
    p_user_id: userId,
    p_access_level: accessLevel,
  });
  if (error) throw new Error(`Não foi possível alterar a permissão: ${error.message}`);
}

export async function removeTripMember(client: SupabaseClient, tripId: string, userId: string) {
  const { error } = await client.rpc("remove_trip_member", {
    p_trip_id: tripId,
    p_user_id: userId,
  });
  if (error) throw new Error(`Não foi possível remover o acesso: ${error.message}`);
}

export async function previewTripShareLink(client: SupabaseClient, token: string) {
  const { data, error } = await client.rpc("preview_trip_share_link", { p_token: token });
  if (error) throw new Error(`Não foi possível abrir o convite: ${error.message}`);
  const preview = (data as TripSharePreview[] | null)?.[0];
  if (!preview) throw new Error("Este convite não é válido ou já foi revogado.");
  return preview;
}

export async function acceptTripShareLink(client: SupabaseClient, token: string) {
  const { data, error } = await client.rpc("accept_trip_share_link", { p_token: token });
  if (error) throw new Error(`Não foi possível aceitar o convite: ${error.message}`);
  if (typeof data !== "string") throw new Error("O Supabase não confirmou o acesso ao checklist.");
  return data;
}
