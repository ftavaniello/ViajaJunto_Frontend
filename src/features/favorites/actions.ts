"use server";

import type { CatalogKind, CatalogPage } from "@/features/explore/catalog";
import { api, defaultMessageFor, isApiError } from "@/lib/api";
import { UNEXPECTED_ERROR_MESSAGE } from "@/lib/auth/messages";
import { getSessionToken } from "@/lib/auth/session";
import { isFavoriteKind, type FavoriteIds, type Result } from "./types";

/** Cards per page, the same as in Explorar. */
const PAGE_SIZE = 9;
const SESSION_EXPIRED_MESSAGE = "Sua sessão expirou. Entre novamente.";
const UNAVAILABLE_MESSAGE = "Este lugar não está mais disponível.";
const INVALID_REQUEST_MESSAGE = defaultMessageFor(400);

function errorMessage(error: unknown, notFound?: string): string {
  if (!isApiError(error)) return UNEXPECTED_ERROR_MESSAGE;
  // Network, timeout and parse messages from the API client are already in Portuguese.
  if (error.kind !== "http" || error.status === undefined) return error.message;
  if (error.status === 401) return SESSION_EXPIRED_MESSAGE;
  if (error.status === 404 && notFound) return notFound;
  return defaultMessageFor(error.status);
}

/**
 * Ids of the destinations and tourist spots the user saved. Visitors, and
 * sessions the backend no longer accepts, get `null`: they cannot favorite.
 */
export async function getFavoriteIds(): Promise<Result<FavoriteIds | null>> {
  const token = await getSessionToken();
  if (!token) return { data: null };
  try {
    return { data: await api.get<FavoriteIds>("/favorites/ids", { token }) };
  } catch (error) {
    if (isApiError(error) && error.status === 401) return { data: null };
    return { error: errorMessage(error) };
  }
}

/** A page of saved destinations or tourist spots, most recently saved first. */
export async function listFavorites(kind: CatalogKind, page: number): Promise<Result<CatalogPage>> {
  if (!isFavoriteKind(kind)) return { error: INVALID_REQUEST_MESSAGE };
  const token = await getSessionToken();
  if (!token) return { error: SESSION_EXPIRED_MESSAGE };

  const params = new URLSearchParams({ page: String(Math.max(1, Math.trunc(page) || 1)), limit: String(PAGE_SIZE) });
  try {
    return { data: await api.get<CatalogPage>(`/favorites/${kind}?${params}`, { token }) };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

/**
 * Saves (`saved = true`) or removes a favorite. Both calls are idempotent in
 * the backend, so repeating one changes nothing. Saving fails with 404 when
 * the place is no longer published.
 */
export async function setFavorite(kind: CatalogKind, id: string, saved: boolean): Promise<Result<true>> {
  if (!isFavoriteKind(kind) || typeof id !== "string" || !id) return { error: INVALID_REQUEST_MESSAGE };
  const token = await getSessionToken();
  if (!token) return { error: SESSION_EXPIRED_MESSAGE };

  const path = `/favorites/${kind}/${encodeURIComponent(id)}`;
  try {
    if (saved) await api.put(path, undefined, { token });
    else await api.delete(path, { token });
    return { data: true };
  } catch (error) {
    return { error: errorMessage(error, UNAVAILABLE_MESSAGE) };
  }
}
