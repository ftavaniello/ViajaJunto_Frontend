// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import type { CatalogDetailData } from "@/features/explore/catalog";
import { catalogItem, catalogPage } from "../../fixtures/explore";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  api: { get },
}));

// Leaflet is covered by LocationMap.test.tsx; here the map only reports what it received.
vi.mock("@/features/explore/LocationMap", () => ({
  default: ({ latitude, longitude, name, zoom }: { latitude: number; longitude: number; name: string; zoom: number }) => (
    <div data-testid="mapa">{`${name} ${latitude} ${longitude} zoom ${zoom}`}</div>
  ),
}));

const { favorites } = vi.hoisted(() => ({
  favorites: { getFavoriteIds: vi.fn(), setFavorite: vi.fn(), listFavorites: vi.fn() },
}));
vi.mock("@/features/favorites/actions", () => favorites);

vi.mock("@/features/explore/review-actions", () => ({
  getOwnReview: vi.fn().mockResolvedValue({ data: { signedIn: false, review: null } }),
  saveReview: vi.fn(),
  deleteReview: vi.fn(),
}));

const { CatalogDetail } = await import("@/features/explore/CatalogDetail");
const { FavoritesProvider } = await import("@/features/favorites/FavoritesProvider");

const destination: CatalogDetailData = {
  ...catalogItem({
    id: "d1",
    name: "Gramado",
    category: "NATURE",
    description: "Cidade da serra gaúcha.",
    photoUrl: "https://example.com/gramado.jpg",
    averageRating: 4.5,
    reviewCount: 2,
  }),
  latitude: -29.378,
  longitude: -50.876,
  latestReviews: [
    { id: "r1", rating: 5, comment: "Lindo.", authorName: "Ana", createdAt: "2026-01-01T12:00:00Z" },
    { id: "r2", rating: 4, comment: null, authorName: "Bruno", createdAt: "2026-01-02T12:00:00Z" },
  ],
};

const spot: CatalogDetailData = {
  ...catalogItem({ id: "p1", name: "Lago Negro", city: "Gramado", category: "PARK" }),
  state: "RS",
  address: "Rua A. J. Renner",
  destinationId: "d1",
  latitude: -29.39,
  longitude: -50.86,
  latestReviews: [],
};

type Routes = {
  details?: () => Promise<unknown>;
  spots?: (params: URLSearchParams) => Promise<unknown>;
  destination?: () => Promise<unknown>;
};

function routes({
  details = async () => destination,
  spots = async () => catalogPage([]),
  destination: parent = async () => ({ id: "d1", name: "Gramado" }),
}: Routes) {
  get.mockImplementation((path: string) => {
    const [route, query] = path.split("?");
    if (route.endsWith("/details")) return details();
    if (route === "/tourist-spots") return spots(new URLSearchParams(query));
    if (route.startsWith("/destinations/")) return parent();
    throw new Error(`Unexpected path ${path}`);
  });
}

const section = (name: string) => within(screen.getByRole("region", { name }));

afterEach(() => {
  vi.clearAllMocks();
});

describe("CatalogDetail — destination", () => {
  it("loads and shows the destination's information", async () => {
    routes({});
    const { container } = render(<CatalogDetail id="d1" kind="destinations" />);

    expect(screen.getByText("Carregando lugar...")).toBeTruthy();
    expect(await screen.findByRole("heading", { level: 1, name: "Gramado" })).toBeTruthy();
    expect(screen.getByText("Destino")).toBeTruthy();
    expect(screen.getByText("Natureza")).toBeTruthy();
    expect(screen.getByLabelText("Nota 4,5 de 5; 2 avaliações")).toBeTruthy();
    expect(section("Sobre").getByText("Cidade da serra gaúcha.")).toBeTruthy();
    expect(container.querySelector("img")?.getAttribute("src")).toBe("https://example.com/gramado.jpg");
    expect(screen.getByRole("link", { name: "← Voltar para explorar" }).getAttribute("href")).toBe("/explorar");
    expect(get).toHaveBeenCalledWith("/destinations/d1/details", expect.anything());
  });

  it("shows a city-level map and the country under Localização", async () => {
    routes({});
    render(<CatalogDetail id="d1" kind="destinations" />);

    const location = within(await screen.findByRole("region", { name: "Localização" }));
    expect((await location.findByTestId("mapa")).textContent).toBe("Gramado -29.378 -50.876 zoom 12");
    expect(location.getByText("País").nextElementSibling?.textContent).toBe("Brasil");
    expect(location.queryByText("Endereço")).toBeNull();
    expect(location.queryByText(/-29\.378/, { selector: "dd" })).toBeNull();
  });

  it("does not render its own <main>, since the layout provides it", async () => {
    routes({});
    const { container } = render(<CatalogDetail id="d1" kind="destinations" />);

    await screen.findByRole("heading", { level: 1 });
    expect(container.querySelector("main")).toBeNull();
  });

  it("encodes the id in the request", async () => {
    routes({});
    render(<CatalogDetail id="a/b c" kind="destinations" />);

    await screen.findByRole("heading", { level: 1 });
    expect(get).toHaveBeenCalledWith("/destinations/a%2Fb%20c/details", expect.anything());
  });

  it("lists the destination's tourist spots with their count", async () => {
    routes({ spots: async () => catalogPage([catalogItem({ id: "p1", name: "Lago Negro" })]) });
    render(<CatalogDetail id="d1" kind="destinations" />);

    expect((await screen.findByRole("link", { name: "Lago Negro" })).getAttribute("href")).toBe("/explorar/pontos/p1");
    expect(section("Pontos turísticos").getByText("1 resultado")).toBeTruthy();
    const params = new URLSearchParams(get.mock.calls.find(([path]) => path.startsWith("/tourist-spots?"))![0].split("?")[1]);
    expect(Object.fromEntries(params)).toEqual({ destinationId: "d1", page: "1", limit: "9" });
  });

  it("shows an empty state for destinations without tourist spots", async () => {
    routes({});
    render(<CatalogDetail id="d1" kind="destinations" />);

    expect(await screen.findByText("Nenhum ponto turístico encontrado")).toBeTruthy();
  });

  it("paginates the tourist spots", async () => {
    routes({
      spots: async (params) => {
        const page = Number(params.get("page"));
        return catalogPage([catalogItem({ id: `p${page}`, name: `Ponto ${page}` })], { page, totalPages: 2, total: 2 });
      },
    });
    render(<CatalogDetail id="d1" kind="destinations" />);

    expect(await screen.findByText("Página 1 de 2")).toBeTruthy();
    expect(section("Pontos turísticos").getByRole("button", { name: "Anterior" }).hasAttribute("disabled")).toBe(true);

    await userEvent.click(section("Pontos turísticos").getByRole("button", { name: "Próxima" }));

    expect(await screen.findByRole("link", { name: "Ponto 2" })).toBeTruthy();
    expect(section("Pontos turísticos").getByRole("button", { name: "Próxima" }).hasAttribute("disabled")).toBe(true);
  });

  it("retries the tourist spots after an error", async () => {
    let fail = true;
    routes({
      spots: async () => {
        if (fail) throw new ApiError("network", "Sem conexão");
        return catalogPage([catalogItem({ id: "p1", name: "Lago Negro" })]);
      },
    });
    render(<CatalogDetail id="d1" kind="destinations" />);

    const spotsSection = within(await screen.findByRole("region", { name: "Pontos turísticos" }));
    expect((await spotsSection.findByRole("alert")).textContent).toContain("Não foi possível carregar os pontos turísticos");

    fail = false;
    await userEvent.click(section("Pontos turísticos").getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByRole("link", { name: "Lago Negro" })).toBeTruthy();
  });
});

describe("CatalogDetail — tourist spot", () => {
  it("shows city, state and country, the category and that there are no reviews", async () => {
    routes({ details: async () => spot });
    render(<CatalogDetail id="p1" kind="tourist-spots" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Lago Negro" })).toBeTruthy();
    expect(screen.getByText("Ponto turístico")).toBeTruthy();
    expect(screen.getByText("Gramado, RS, Brasil")).toBeTruthy();
    expect(screen.getByText("Parque")).toBeTruthy();
    expect(screen.getByText("Ainda sem avaliações")).toBeTruthy();
    expect(get).toHaveBeenCalledWith("/tourist-spots/p1/details", expect.anything());
  });

  it("shows a street-level map, address, city, country and the destination it belongs to", async () => {
    routes({ details: async () => spot });
    render(<CatalogDetail id="p1" kind="tourist-spots" />);

    const location = within(await screen.findByRole("region", { name: "Localização" }));
    expect((await location.findByTestId("mapa")).textContent).toBe("Lago Negro -29.39 -50.86 zoom 16");
    const value = (label: string) => location.getByText(label).nextElementSibling?.textContent;
    expect(value("Endereço")).toBe("Rua A. J. Renner");
    expect(value("Cidade")).toBe("Gramado, RS");
    expect(value("País")).toBe("Brasil");

    const link = await location.findByRole("link", { name: "Gramado" });
    expect(link.getAttribute("href")).toBe("/explorar/destinos/d1");
    expect(get).toHaveBeenCalledWith("/destinations/d1", expect.anything());
  });

  it("explains when the destination name cannot be loaded", async () => {
    routes({
      details: async () => spot,
      destination: async () => {
        throw new ApiError("http", "Not Found", { status: 404 });
      },
    });
    render(<CatalogDetail id="p1" kind="tourist-spots" />);

    expect(await screen.findByText("Não foi possível carregar o destino.")).toBeTruthy();
  });

  it("does not list other tourist spots or show unavailable data", async () => {
    routes({
      details: async () => ({
        ...spot,
        address: null,
        destinationId: null,
        latitude: null,
        longitude: null,
        photoUrl: "ftp://x",
      }),
    });
    const { container } = render(<CatalogDetail id="p1" kind="tourist-spots" />);

    const location = within(await screen.findByRole("region", { name: "Localização" }));
    expect(location.queryByText("Endereço")).toBeNull();
    expect(location.queryByTestId("mapa")).toBeNull();
    expect(location.queryByText("Destino")).toBeNull();
    expect(screen.queryByRole("region", { name: "Pontos turísticos" })).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(get).toHaveBeenCalledOnce();
  });
});

describe("CatalogDetail — reviews", () => {
  it("lists author, rating, comment and date of each review", async () => {
    routes({});
    render(<CatalogDetail id="d1" kind="destinations" />);

    const reviews = within(await screen.findByRole("region", { name: "Avaliações" }));
    const items = reviews.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByText("Ana")).toBeTruthy();
    expect(within(items[0]).getByLabelText("Nota 5 de 5")).toBeTruthy();
    expect(within(items[0]).getByText("Lindo.")).toBeTruthy();
    expect(within(items[0]).getByText("1 de janeiro de 2026").getAttribute("datetime")).toBe("2026-01-01T12:00:00Z");
    expect(within(items[1]).getByLabelText("Nota 4 de 5")).toBeTruthy();
  });

  it("shows an empty state without reviews", async () => {
    routes({ details: async () => ({ ...destination, averageRating: null, reviewCount: 0, latestReviews: [] }) });
    render(<CatalogDetail id="d1" kind="destinations" />);

    const reviews = within(await screen.findByRole("region", { name: "Avaliações" }));
    expect(reviews.getByText("Nenhuma avaliação ainda")).toBeTruthy();
  });

  it("says only the most recent reviews are shown when there are more", async () => {
    routes({ details: async () => ({ ...destination, reviewCount: 25 }) });
    render(<CatalogDetail id="d1" kind="destinations" />);

    const reviews = within(await screen.findByRole("region", { name: "Avaliações" }));
    expect(reviews.getByText("Mostrando as 2 avaliações mais recentes de 25.")).toBeTruthy();
  });

  it("does not add that note when every review is shown", async () => {
    routes({});
    render(<CatalogDetail id="d1" kind="destinations" />);

    const reviews = within(await screen.findByRole("region", { name: "Avaliações" }));
    expect(reviews.queryByText(/Mostrando as/)).toBeNull();
  });
});

describe("CatalogDetail — errors", () => {
  it("shows an error with a working retry when the details fail", async () => {
    let fail = true;
    routes({
      details: async () => {
        if (fail) throw new ApiError("http", "Not Found", { status: 404 });
        return destination;
      },
    });
    render(<CatalogDetail id="d1" kind="destinations" />);

    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível carregar este lugar");

    fail = false;
    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "Gramado" })).toBeTruthy());
  });
});

describe("CatalogDetail — favorites", () => {
  it("lets signed-in users save the place from the header", async () => {
    routes({ details: async () => spot });
    favorites.getFavoriteIds.mockResolvedValue({ data: { destinationIds: [], touristSpotIds: [] } });
    favorites.setFavorite.mockResolvedValue({ data: true });
    render(<FavoritesProvider><CatalogDetail id="p1" kind="tourist-spots" /></FavoritesProvider>);

    await userEvent.click(await screen.findByRole("button", { name: "Salvar Lago Negro nos favoritos" }));

    expect(favorites.setFavorite).toHaveBeenCalledWith("tourist-spots", "p1", true);
    expect(await screen.findByRole("button", { name: "Remover Lago Negro dos favoritos" })).toBeTruthy();
  });

  it("shows no favorite button to visitors", async () => {
    routes({});
    favorites.getFavoriteIds.mockResolvedValue({ data: null });
    render(<FavoritesProvider><CatalogDetail id="d1" kind="destinations" /></FavoritesProvider>);

    await screen.findByRole("heading", { level: 1, name: "Gramado" });
    await waitFor(() => expect(favorites.getFavoriteIds).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: /favoritos/ })).toBeNull();
  });
});
