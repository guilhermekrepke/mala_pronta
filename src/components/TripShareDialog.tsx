"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { LuCopy as Copy, LuX as X } from "react-icons/lu";
import {
  createTripShareLink,
  listTripMembers,
  listTripShareLinks,
  removeTripMember,
  revokeTripShareLink,
  TripMember,
  TripShareAccess,
  TripShareLink,
  updateTripMemberAccess,
} from "@/lib/trip-sharing";

export function TripShareDialog({
  client,
  tripId,
  tripName,
  onClose,
}: {
  client: SupabaseClient;
  tripId: string;
  tripName: string;
  onClose: () => void;
}) {
  const [accessLevel, setAccessLevel] = useState<TripShareAccess>("edit");
  const [links, setLinks] = useState<TripShareLink[]>([]);
  const [members, setMembers] = useState<TripMember[]>([]);
  const [generatedUrl, setGeneratedUrl] = useState("");
  const [generatedAccessLevel, setGeneratedAccessLevel] = useState<TripShareAccess>("edit");
  const [copyMessage, setCopyMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([listTripShareLinks(client, tripId), listTripMembers(client, tripId)])
      .then(([loadedLinks, loadedMembers]) => {
        if (!active) return;
        setLinks(loadedLinks);
        setMembers(loadedMembers);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Não foi possível carregar o compartilhamento.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [client, tripId]);

  async function reloadShareData() {
    const [loadedLinks, loadedMembers] = await Promise.all([
      listTripShareLinks(client, tripId),
      listTripMembers(client, tripId),
    ]);
    setLinks(loadedLinks);
    setMembers(loadedMembers);
  }

  async function createLink() {
    setBusy(true);
    setError("");
    setCopyMessage("");
    try {
      const token = await createTripShareLink(client, tripId, accessLevel);
      setGeneratedUrl(`${window.location.origin}/compartilhar/${token}`);
      setGeneratedAccessLevel(accessLevel);
      await reloadShareData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível criar o link.");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink(token: string, linkAccessLevel: TripShareAccess) {
    const url = `${window.location.origin}/compartilhar/${token}`;
    setGeneratedUrl(url);
    setGeneratedAccessLevel(linkAccessLevel);
    setError("");
    setCopyMessage("");
    try {
      await navigator.clipboard.writeText(url);
      setCopyMessage("Link copiado. A pessoa precisará entrar na própria conta e aceitar o convite.");
    } catch {
      setError("Não foi possível copiar automaticamente. Selecione e copie o link exibido abaixo.");
    }
  }

  async function revokeLink(link: TripShareLink) {
    if (!window.confirm("Revogar este link? Pessoas que já aceitaram continuarão com acesso até você removê-las abaixo.")) return;
    setBusy(true);
    setError("");
    try {
      await revokeTripShareLink(client, link.token);
      await reloadShareData();
      if (generatedUrl.endsWith(link.token)) setGeneratedUrl("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível revogar o link.");
    } finally {
      setBusy(false);
    }
  }

  async function changeMemberAccess(member: TripMember, nextAccess: TripShareAccess) {
    setBusy(true);
    setError("");
    try {
      await updateTripMemberAccess(client, tripId, member.user_id, nextAccess);
      await reloadShareData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível alterar a permissão.");
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(member: TripMember) {
    if (!window.confirm(`Remover o acesso de ${member.email ?? "esta pessoa"} a esta viagem?`)) return;
    setBusy(true);
    setError("");
    try {
      await removeTripMember(client, tripId, member.user_id);
      await reloadShareData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível remover o acesso.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
        className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[24px] border border-[#292433] bg-[#0f0d15] p-5 shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="section-eyebrow">CHECKLIST COMPARTILHADO</p>
            <h2 id="share-dialog-title" className="mt-1 text-2xl">Compartilhar viagem</h2>
            <p className="mt-1 text-sm text-stone-400">{tripName}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="grid h-10 w-10 place-items-center rounded-full text-stone-400 hover:bg-white/10">
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-[#292433] p-4">
          <p className="text-sm font-semibold">Criar convite por link</p>
          <p className="mt-1 text-xs leading-5 text-stone-500">
            O convite compartilha somente este checklist. Quem receber precisa entrar na própria conta e aceitar.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="share-access-level">Permissão do link</label>
            <select
              id="share-access-level"
              value={accessLevel}
              onChange={(event) => setAccessLevel(event.target.value as TripShareAccess)}
              className="text-field min-h-11 flex-1"
            >
              <option value="edit">Pode editar o checklist</option>
              <option value="read">Somente leitura</option>
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={createLink}
              className="min-h-11 rounded-full bg-[#29CC81] px-4 text-sm font-semibold text-[#03180B] hover:bg-[#ff75a9] disabled:opacity-60"
            >
              {busy ? "Aguarde..." : "Criar link"}
            </button>
          </div>
          {generatedUrl && (
            <div className="mt-3">
              <label className="field-label">
                Link criado
                <input readOnly value={generatedUrl} className="text-field" onFocus={(event) => event.currentTarget.select()} />
              </label>
              <p className="mt-1 text-xs text-stone-500">A permissão deste link: {generatedAccessLevel === "edit" ? "editar" : "somente leitura"}.</p>
            </div>
          )}
          {copyMessage && <p role="status" className="mt-2 text-xs text-emerald-300">{copyMessage}</p>}
        </div>

        {error && <p role="alert" className="mt-3 rounded-xl bg-rose-950/60 px-3 py-2 text-sm text-rose-200">{error}</p>}
        {loading ? (
          <p className="mt-5 text-sm text-stone-400">Carregando acessos...</p>
        ) : (
          <>
            <section className="mt-5">
              <h3 className="text-sm font-semibold">Pessoas com acesso ({members.length})</h3>
              {members.length === 0 ? (
                <p className="mt-2 text-xs text-stone-500">Ninguém aceitou um convite ainda.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[#292433] rounded-xl border border-[#292433] px-3">
                  {members.map((member) => (
                    <li key={member.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm">{member.email ?? member.user_id}</p>
                        <p className="text-xs text-stone-500">Acesso à viagem</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Permissão de ${member.email ?? member.user_id}`}
                          value={member.access_level}
                          disabled={busy}
                          onChange={(event) => void changeMemberAccess(member, event.target.value as TripShareAccess)}
                          className="text-field min-h-9 w-auto py-1 text-xs"
                        >
                          <option value="read">Leitura</option>
                          <option value="edit">Edição</option>
                        </select>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void removeMember(member)}
                          className="min-h-9 rounded-full px-3 text-xs text-rose-300 hover:bg-rose-950/50 disabled:opacity-50"
                        >
                          Remover
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="mt-5">
              <h3 className="text-sm font-semibold">Links de convite</h3>
              {links.length === 0 ? (
                <p className="mt-2 text-xs text-stone-500">Você ainda não criou links.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {links.map((link) => (
                    <li key={link.token} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#292433] p-3">
                      <div>
                        <p className="text-sm">{link.access_level === "edit" ? "Pode editar" : "Somente leitura"}</p>
                        <p className="mt-1 text-xs text-stone-500">
                          {link.revoked_at ? "Revogado" : "Ativo"} · criado em {new Date(link.created_at).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                      {!link.revoked_at && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void copyLink(link.token, link.access_level)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white/5 px-3 text-xs text-[#4de0ff] hover:bg-white/10"
                          >
                            <Copy size={13} /> Copiar
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void revokeLink(link)}
                            className="min-h-9 rounded-full px-3 text-xs text-rose-300 hover:bg-rose-950/50 disabled:opacity-50"
                          >
                            Revogar
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </section>
    </div>
  );
}
