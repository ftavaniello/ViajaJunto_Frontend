import { api } from "@/lib/api";

export type CatalogKind = "destinations" | "tourist-spots";

export type CatalogItem = {
  id: string;
  name: string;
  country: string;
  city?: string;
  category: string | null;
  description: string | null;
  photoUrl: string | null;
  averageRating: number | null;
  reviewCount: number;
};

export type CatalogPage = {
  data: CatalogItem[];
  meta: { page: number; totalPages: number; total: number; hasNext: boolean; hasPrevious: boolean };
};

export function catalogPath(kind: CatalogKind, query: string, page: number): string {
  const params = new URLSearchParams({ page: String(page), limit: "9" });
  const trimmed = query.trim();
  if (trimmed) params.set("q", trimmed);
  return `/api/${kind}?${params.toString()}`;
}

export function listCatalog(kind: CatalogKind, query: string, page: number, signal?: AbortSignal) {
  return api.get<CatalogPage>(catalogPath(kind, query, page), { signal });
}

export const categoryLabels: Record<string, string> = {
  CITY: "Cidade", BEACH: "Praia", NATURE: "Natureza", CULTURAL: "Cultura",
  PARK: "Parque", MUSEUM: "Museu", MONUMENT: "Monumento", HISTORICAL: "Histórico",
  ENTERTAINMENT: "Entretenimento", OTHER: "Outros",
};
