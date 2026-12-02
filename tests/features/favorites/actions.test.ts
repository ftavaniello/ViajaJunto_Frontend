import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import type { CatalogKind } from "@/features/explore/catalog";

const { cookieStore, get, put, del } = vi.hoisted(() => ({
  cookieStore: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  get: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: { get, put, delete: del, post: vi.fn(), patch: vi.fn() },
}));

const { getFavoriteIds, listFavorites, setFavorite } = await import("@/features/favorites/actions");

const SESSION_EXPIRED = { error: "Sua sessão expirou. Entre novamente." };

beforeEach(() => {
  cookieStore.get.mockReturnValue({ value: "jwt" });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("getFavoriteIds", () => {
  it("returns the ids of the saved destinations and tourist spots", async () => {
    const ids = { destinationIds: ["d1"], touristSpotIds: ["p1", "p2"] };
    get.mockResolvedValue(ids);

    expect(await getFavoriteIds()).toEqual({ data: ids });
    expect(get).toHaveBeenCalledWith("/favorites/ids", { token: "jwt" });
  });

  it("returns null for visitors, without calling the backend", async () => {
    cookieStore.get.mockReturnValue(undefined);

    expect(await getFavoriteIds()).toEqual({ data: null });
    expect(get).not.toHaveBeenCalled();
  });

  it("returns null when the backend no longer accepts the session", async () => {
    get.mockRejectedValue(new ApiError("http", "Unauthorized", { status: 401 }));

    expect(await getFavoriteIds()).toEqual({ data: null });
  });

  it("reports other failures in Portuguese", async () => {
    get.mockRejectedValue(new ApiError("network", "Não foi possível conectar ao servidor."));
    expect(await getFavoriteIds()).toEqual({ error: "Não foi possível conectar ao servidor." });

    get.mockRejectedValue(new ApiError("http", "Internal Server Error", { status: 500 }));
    expect(await getFavoriteIds()).toEqual({ error: "Erro no servidor. Tente novamente mais tarde." });
  });
});

describe("listFavorites", () => {
  it.each([
    ["destinations", "/favorites/destinations?page=2&limit=9"],
    ["tourist-spots", "/favorites/tourist-spots?page=2&limit=9"],
  ] as const)("lists a page of 9 saved %s", async (kind, path) => {
    const page = { data: [], meta: { page: 2, totalPages: 2, total: 9, hasNext: false, hasPrevious: true } };
    get.mockResolvedValue(page);

    expect(await listFavorites(kind, 2)).toEqual({ data: page });
    expect(get).toHaveBeenCalledWith(path, { token: "jwt" });
  });

  it("asks for page 1 when the page is not a positive number", async () => {
    get.mockResolvedValue({ data: [], meta: {} });

    await listFavorites("destinations", 0);
    await listFavorites("destinations", Number.NaN);

    expect(get).toHaveBeenNthCalledWith(1, "/favorites/destinations?page=1&limit=9", { token: "jwt" });
    expect(get).toHaveBeenNthCalledWith(2, "/favorites/destinations?page=1&limit=9", { token: "jwt" });
  });

  it("rejects kinds other than destinations and tourist spots", async () => {
    expect(await listFavorites("trips" as CatalogKind, 1)).toEqual({
      error: "Dados inválidos. Verifique as informações e tente novamente.",
    });
    expect(get).not.toHaveBeenCalled();
  });

  it("asks to sign in again without a session or with an expired token", async () => {
    cookieStore.get.mockReturnValue(undefined);
    expect(await listFavorites("destinations", 1)).toEqual(SESSION_EXPIRED);
    expect(get).not.toHaveBeenCalled();

    cookieStore.get.mockReturnValue({ value: "jwt" });
    get.mockRejectedValue(new ApiError("http", "Unauthorized", { status: 401 }));
    expect(await listFavorites("destinations", 1)).toEqual(SESSION_EXPIRED);
  });
});

describe("setFavorite", () => {
  it("saves with PUT and removes with DELETE, encoding the id", async () => {
    put.mockResolvedValue(undefined);
    del.mockResolvedValue(undefined);

    expect(await setFavorite("destinations", "a/b", true)).toEqual({ data: true });
    expect(put).toHaveBeenCalledWith("/favorites/destinations/a%2Fb", undefined, { token: "jwt" });

    expect(await setFavorite("tourist-spots", "p1", false)).toEqual({ data: true });
    expect(del).toHaveBeenCalledWith("/favorites/tourist-spots/p1", { token: "jwt" });
  });

  it("explains that a place that is no longer published cannot be saved", async () => {
    put.mockRejectedValue(new ApiError("http", "Not Found", { status: 404 }));

    expect(await setFavorite("destinations", "d1", true)).toEqual({ error: "Este lugar não está mais disponível." });
  });

  it("rejects an invalid kind or an empty id", async () => {
    const invalid = { error: "Dados inválidos. Verifique as informações e tente novamente." };

    expect(await setFavorite("users" as CatalogKind, "d1", true)).toEqual(invalid);
    expect(await setFavorite("destinations", "", true)).toEqual(invalid);
    expect(put).not.toHaveBeenCalled();
  });

  it("asks to sign in again without a session or with an expired token", async () => {
    cookieStore.get.mockReturnValue(undefined);
    expect(await setFavorite("destinations", "d1", true)).toEqual(SESSION_EXPIRED);
    expect(put).not.toHaveBeenCalled();

    cookieStore.get.mockReturnValue({ value: "jwt" });
    del.mockRejectedValue(new ApiError("http", "Unauthorized", { status: 401 }));
    expect(await setFavorite("destinations", "d1", false)).toEqual(SESSION_EXPIRED);
  });
});
