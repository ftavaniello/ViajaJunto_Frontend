import type { CatalogItem, CatalogPage } from "@/features/explore/catalog";

/** Builders for the explore tests; values are fixtures, never shown in the app. */
export function catalogItem(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: "1",
    name: "Gramado",
    country: "Brasil",
    category: null,
    description: null,
    photoUrl: null,
    averageRating: null,
    reviewCount: 0,
    ...overrides,
  };
}

export function catalogPage(items: CatalogItem[], meta: Partial<CatalogPage["meta"]> = {}): CatalogPage {
  return {
    data: items,
    meta: { page: 1, totalPages: 1, total: items.length, hasNext: false, hasPrevious: false, ...meta },
  };
}
