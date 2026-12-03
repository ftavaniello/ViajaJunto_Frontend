"use server";

import { api, isApiError } from "@/lib/api";
import { getSession, getSessionToken } from "@/lib/auth/session";
import type { CatalogKind } from "./catalog";

export type OwnReview = { id: string; userId: string; rating: number; comment: string | null };
type Result<T> = { data: T; error?: never } | { data?: never; error: string };
type Page = { data: OwnReview[]; meta: { hasNext: boolean } };
const validKind = (kind: CatalogKind) => kind === "destinations" || kind === "tourist-spots";
const endpoint = (kind: CatalogKind) => kind === "destinations" ? "/destination-reviews" : "/reviews";

function errorMessage(error: unknown, kind: CatalogKind, operation: "create" | "change" | "load") {
  if (isApiError(error)) {
    if (error.status === 401) return "Sua sessão expirou. Entre novamente.";
    if (error.status === 403) return operation === "create"
      ? kind === "destinations" ? "Para avaliar este destino, você precisa ter participado de uma viagem concluída até ele." : "Você não pode avaliar um ponto turístico que cadastrou."
      : "Você não tem permissão para alterar esta avaliação.";
    if (error.status === 409) return "Você já avaliou este lugar. Atualize a página para editar sua avaliação.";
    if (error.status === 404) return "Este lugar ou avaliação não está mais disponível.";
    if (error.status === 400 || error.status === 422) return "Confira a nota e o comentário.";
    if (error.kind === "network" || error.kind === "timeout") return error.message;
  }
  return operation === "load" ? "Não foi possível carregar sua avaliação. Tente novamente." : "Não foi possível salvar a alteração. Tente novamente.";
}

export async function getOwnReview(kind: CatalogKind, placeId: string): Promise<Result<{ signedIn: boolean; review: OwnReview | null }>> {
  if (!validKind(kind) || !placeId) return { error: "Lugar inválido." };
  const token = await getSessionToken();
  if (!token) return { data: { signedIn: false, review: null } };
  try {
    const user = await getSession();
    if (!user) return { error: "Não foi possível confirmar sua sessão. Entre novamente ou tente mais tarde." };
    let page = 1;
    while (true) {
      const params = new URLSearchParams({ [kind === "destinations" ? "destinationId" : "touristSpotId"]: placeId, page: String(page), limit: "100" });
      if (kind === "tourist-spots") params.set("userId", user.id);
      const result = await api.get<Page>(endpoint(kind) + "?" + params, { token });
      const review = result.data.find((item) => item.userId === user.id);
      if (review) return { data: { signedIn: true, review } };
      if (!result.meta.hasNext) return { data: { signedIn: true, review: null } };
      page++;
    }
  } catch (error) { return { error: errorMessage(error, kind, "load") }; }
}

export async function saveReview(kind: CatalogKind, placeId: string, rating: number, comment: string, reviewId?: string): Promise<Result<true>> {
  if (!validKind(kind) || !placeId || !Number.isInteger(rating) || rating < 1 || rating > 5 || typeof comment !== "string" || comment.length > 2000) return { error: "Escolha uma nota de 1 a 5 e escreva um comentário de até 2000 caracteres." };
  const token = await getSessionToken();
  if (!token) return { error: "Sua sessão expirou. Entre novamente." };
  const body = { rating, comment: comment.trim() };
  try {
    if (reviewId) await api.patch(endpoint(kind) + "/" + encodeURIComponent(reviewId), body, { token });
    else await api.post(endpoint(kind), { ...body, [kind === "destinations" ? "destinationId" : "touristSpotId"]: placeId }, { token });
    return { data: true };
  } catch (error) { return { error: errorMessage(error, kind, reviewId ? "change" : "create") }; }
}

export async function deleteReview(kind: CatalogKind, reviewId: string): Promise<Result<true>> {
  if (!validKind(kind) || !reviewId) return { error: "Avaliação inválida." };
  const token = await getSessionToken();
  if (!token) return { error: "Sua sessão expirou. Entre novamente." };
  try { await api.delete(endpoint(kind) + "/" + encodeURIComponent(reviewId), { token }); return { data: true }; }
  catch (error) { return { error: errorMessage(error, kind, "change") }; }
}
