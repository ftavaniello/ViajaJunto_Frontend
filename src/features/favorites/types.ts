import type { CatalogKind } from "@/features/explore/catalog";

/** Response of `GET /favorites/ids`: what the user saved, to mark it in any list. */
export type FavoriteIds = {
  destinationIds: string[];
  touristSpotIds: string[];
};

export const FAVORITE_KINDS: readonly CatalogKind[] = ["destinations", "tourist-spots"];

export function isFavoriteKind(value: unknown): value is CatalogKind {
  return FAVORITE_KINDS.includes(value as CatalogKind);
}

export type Result<T> = { data: T; error?: never } | { data?: never; error: string };
