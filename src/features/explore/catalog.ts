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

export type CatalogReview = {
  id: string;
  rating: number;
  comment: string | null;
  authorName: string;
  createdAt: string;
};

/** Response of `GET /destinations/:id/details` and `GET /tourist-spots/:id/details`. */
export type CatalogDetailData = CatalogItem & {
  /** Tourist spots only. */
  state?: string | null;
  /** Tourist spots only. */
  address?: string | null;
  /** Tourist spots only: the destination the spot belongs to, if any. */
  destinationId?: string | null;
  latitude: number | null;
  longitude: number | null;
  /** The 10 most recent reviews, newest first. */
  latestReviews: CatalogReview[];
};

/** The backend returns at most this many reviews in `latestReviews`. */
export const LATEST_REVIEWS_LIMIT = 10;

export type CatalogPage = {
  data: CatalogItem[];
  meta: { page: number; totalPages: number; total: number; hasNext: boolean; hasPrevious: boolean };
};

export function catalogPath(kind: CatalogKind, query: string, page: number): string {
  const params = new URLSearchParams({ page: String(page), limit: "9" });
  const trimmed = query.trim();
  if (trimmed) params.set("q", trimmed);
  return `/${kind}?${params.toString()}`;
}

export function listCatalog(kind: CatalogKind, query: string, page: number, signal?: AbortSignal) {
  return api.get<CatalogPage>(catalogPath(kind, query, page), { signal });
}

export const categoryLabels: Record<string, string> = {
  CITY: "Cidade", BEACH: "Praia", NATURE: "Natureza", CULTURAL: "Cultura",
  PARK: "Parque", MUSEUM: "Museu", MONUMENT: "Monumento", HISTORICAL: "Histórico",
  ENTERTAINMENT: "Entretenimento", OTHER: "Outros",
};

export function formatRating(value: number): string {
  return value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
}

export function reviewCountLabel(count: number): string {
  return `${count} ${count === 1 ? "avaliação" : "avaliações"}`;
}

/** "City, State, Country", skipping parts that are missing. */
export function formatPlace(parts: Array<string | null | undefined>): string {
  return parts.filter((part) => part && part.trim()).join(", ");
}

/** Review dates in Brazilian time, e.g. "1 de dezembro de 2026". */
export function formatReviewDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });
}
