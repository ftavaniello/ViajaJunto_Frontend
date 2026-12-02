"use server";

import { api, isApiError } from "@/lib/api";
import { getSessionToken } from "@/lib/auth/session";

type Member = { id: string; userId: string; permission: "EDITOR" | "VIEWER" };
type Page = { data: Member[]; meta: { page: number; totalPages: number; hasPrevious: boolean; hasNext: boolean } };
export type Participant = Member & { name: string | null };
export type ParticipantsPage = { creator: string | null; members: Participant[]; meta: Page["meta"] };
type Result<T> = { data: T; error?: never } | { data?: never; error: string };

async function requireToken() {
  const token = await getSessionToken();
  if (!token) throw new Error("Sessão expirada");
  return token;
}
function errorMessage(error: unknown) {
  if (isApiError(error)) {
    if (error.status === 401) return "Sua sessão expirou. Entre novamente.";
    if (error.status === 403) return "Você não tem permissão para realizar esta ação.";
    if (error.status === 404) return "Viagem ou participante não encontrado, ou acesso indisponível.";
    if (error.kind === "network" || error.kind === "timeout") return error.message;
  }
  if (error instanceof Error && error.message === "Sessão expirada") return "Sua sessão expirou. Entre novamente.";
  return "Não foi possível concluir a operação. Tente novamente.";
}

export async function getParticipants(tripId: string, creatorId: string, page: number): Promise<Result<ParticipantsPage>> {
  try {
    const token = await requireToken();
    const params = new URLSearchParams({ tripId, page: String(page), limit: "10" });
    const members = await api.get<Page>(`/trip-members?${params}`, { token });
    async function name(id: string) {
      try { return (await api.get<{ name: string }>(`/users/${encodeURIComponent(id)}`, { token })).name; }
      catch { return null; }
    }
    const [creator, ...names] = await Promise.all([name(creatorId), ...members.data.map((member) => name(member.userId))]);
    return { data: { creator, members: members.data.map((member, index) => ({ ...member, name: names[index] })), meta: members.meta } };
  } catch (error) { return { error: errorMessage(error) }; }
}

export async function getInviteCode(tripId: string): Promise<Result<string>> {
  try {
    const response = await api.get<{ code: string }>(`/trips/${encodeURIComponent(tripId)}/invite-code`, { token: await requireToken() });
    return { data: response.code };
  } catch (error) { return { error: errorMessage(error) }; }
}

export async function changePermission(memberId: string, permission: "EDITOR" | "VIEWER"): Promise<Result<true>> {
  if (permission !== "EDITOR" && permission !== "VIEWER") return { error: "Permissão inválida." };
  try {
    await api.patch(`/trip-members/${encodeURIComponent(memberId)}`, { permission }, { token: await requireToken() });
    return { data: true };
  } catch (error) { return { error: errorMessage(error) }; }
}

export async function removeParticipant(memberId: string): Promise<Result<true>> {
  try {
    await api.delete(`/trip-members/${encodeURIComponent(memberId)}`, { token: await requireToken() });
    return { data: true };
  } catch (error) { return { error: errorMessage(error) }; }
}
