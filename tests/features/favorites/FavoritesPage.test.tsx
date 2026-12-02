// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogKind, CatalogPage } from "@/features/explore/catalog";
import { catalogItem, catalogPage } from "../../fixtures/explore";

const { actions } = vi.hoisted(() => ({
  actions: { getFavoriteIds: vi.fn(), setFavorite: vi.fn(), listFavorites: vi.fn() },
}));

vi.mock("@/features/favorites/actions", () => actions);

const { FavoritesPage } = await import("@/features/favorites/FavoritesPage");

type Responder = (kind: CatalogKind, page: number) => Promise<{ data?: CatalogPage; error?: string }>;

function respond(responder: Responder) {
  actions.listFavorites.mockImplementation((kind: CatalogKind, page: number) => responder(kind, page));
}

const section = (name: string) => within(screen.getByRole("region", { name }));

beforeEach(() => {
  actions.getFavoriteIds.mockResolvedValue({ data: { destinationIds: ["d1"], touristSpotIds: ["p1", "p2"] } });
  actions.setFavorite.mockResolvedValue({ data: true });
  respond(async (kind) => ({
    data: kind === "destinations"
      ? catalogPage([catalogItem({ id: "d1", name: "Gramado" })])
      : catalogPage([
        catalogItem({ id: "p1", name: "Lago Negro", city: "Gramado" }),
        catalogItem({ id: "p2", name: "Mini Mundo", city: "Gramado" }),
      ]),
  }));
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("FavoritesPage", () => {
  it("shows loading states and then the saved destinations and tourist spots", async () => {
    render(<FavoritesPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Favoritos" })).toBeTruthy();
    expect(screen.getByText("Carregando destinos...")).toBeTruthy();
    expect(screen.getByText("Carregando pontos turísticos...")).toBeTruthy();

    expect(await section("Destinos").findByRole("link", { name: "Gramado" })).toBeTruthy();
    expect(section("Destinos").getByText("1 salvo")).toBeTruthy();
    expect(section("Pontos turísticos").getByRole("link", { name: "Lago Negro" }).getAttribute("href")).toBe("/explorar/pontos/p1");
    expect(section("Pontos turísticos").getByText("2 salvos")).toBeTruthy();
    expect(actions.listFavorites).toHaveBeenCalledWith("destinations", 1);
    expect(actions.listFavorites).toHaveBeenCalledWith("tourist-spots", 1);
  });

  it("marks every listed place as a favorite", async () => {
    render(<FavoritesPage />);

    expect(await screen.findByRole("button", { name: "Remover Gramado dos favoritos" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Remover Lago Negro dos favoritos" })).toBeTruthy();
  });

  it("guides to Explorar when nothing is saved", async () => {
    respond(async () => ({ data: catalogPage([]) }));
    render(<FavoritesPage />);

    expect(await section("Destinos").findByText("Nenhum destino salvo")).toBeTruthy();
    expect(section("Pontos turísticos").getByText("Nenhum ponto turístico salvo")).toBeTruthy();
    expect(section("Destinos").getByRole("link", { name: "Ir para Explorar" }).getAttribute("href")).toBe("/explorar");
  });

  it("shows the error of one section and retries only that section", async () => {
    let fail = true;
    respond(async (kind) => kind === "destinations" && fail
      ? { error: "Erro no servidor. Tente novamente mais tarde." }
      : { data: catalogPage([catalogItem({ id: `${kind}-1`, name: kind === "destinations" ? "Gramado" : "Lago Negro" })]) });
    render(<FavoritesPage />);

    expect(await section("Destinos").findByText("Não foi possível carregar destinos")).toBeTruthy();
    expect(section("Destinos").getByText("Erro no servidor. Tente novamente mais tarde.")).toBeTruthy();
    expect(section("Pontos turísticos").getByRole("link", { name: "Lago Negro" })).toBeTruthy();

    fail = false;
    await userEvent.click(section("Destinos").getByRole("button", { name: "Tentar novamente" }));

    expect(await section("Destinos").findByRole("link", { name: "Gramado" })).toBeTruthy();
    expect(actions.listFavorites.mock.calls.filter(([kind]) => kind === "tourist-spots")).toHaveLength(1);
  });

  it("shows an error when the request itself fails", async () => {
    actions.listFavorites.mockRejectedValue(new Error("offline"));
    render(<FavoritesPage />);

    expect(await section("Destinos").findByText("Não foi possível carregar. Tente novamente.")).toBeTruthy();
  });

  it("pages through the favorites of one section", async () => {
    respond(async (kind, page) => ({
      data: kind === "destinations"
        ? catalogPage([catalogItem({ id: `d${page}`, name: `Destino ${page}` })], { page, totalPages: 2, total: 10, hasNext: page < 2, hasPrevious: page > 1 })
        : catalogPage([]),
    }));
    render(<FavoritesPage />);

    await section("Destinos").findByRole("link", { name: "Destino 1" });
    expect(section("Destinos").getByText("Página 1 de 2")).toBeTruthy();
    expect((section("Destinos").getByRole("button", { name: "Anterior" }) as HTMLButtonElement).disabled).toBe(true);

    await userEvent.click(section("Destinos").getByRole("button", { name: "Próxima" }));

    expect(await section("Destinos").findByRole("link", { name: "Destino 2" })).toBeTruthy();
    expect(section("Destinos").getByText("Página 2 de 2")).toBeTruthy();
    expect(actions.listFavorites).toHaveBeenCalledWith("destinations", 2);
  });

  it("reloads the section after a favorite is removed, keeping the cards while it loads", async () => {
    let saved = ["Lago Negro", "Mini Mundo"];
    let finishReload: () => void = () => {};
    respond(async (kind) => {
      if (kind === "destinations") return { data: catalogPage([]) };
      const items = saved.map((name, index) => catalogItem({ id: `p${index + 1}`, name }));
      if (saved.length === 1) await new Promise<void>((resolve) => (finishReload = resolve));
      return { data: catalogPage(items) };
    });
    // The backend forgets the favorite as soon as it is removed.
    actions.setFavorite.mockImplementation(async () => {
      saved = ["Mini Mundo"];
      return { data: true };
    });
    render(<FavoritesPage />);

    await userEvent.click(await screen.findByRole("button", { name: "Remover Lago Negro dos favoritos" }));
    expect(actions.setFavorite).toHaveBeenCalledWith("tourist-spots", "p1", false);

    // While the section reloads, the previous cards stay and there is no loading message.
    await waitFor(() => expect(actions.listFavorites).toHaveBeenCalledTimes(3));
    expect(section("Pontos turísticos").getByRole("link", { name: "Lago Negro" })).toBeTruthy();
    expect(section("Pontos turísticos").queryByText("Carregando pontos turísticos...")).toBeNull();

    finishReload();
    await waitFor(() => expect(section("Pontos turísticos").queryByRole("link", { name: "Lago Negro" })).toBeNull());
    expect(section("Pontos turísticos").getByRole("link", { name: "Mini Mundo" })).toBeTruthy();
    // Only the changed section is loaded again.
    expect(actions.listFavorites.mock.calls.filter(([kind]) => kind === "destinations")).toHaveLength(1);
  });

  it("goes back a page when the last favorite of a page is removed", async () => {
    let lastPageEmpty = false;
    respond(async (kind, page) => {
      if (kind === "tourist-spots") return { data: catalogPage([]) };
      if (page === 2) {
        return {
          data: lastPageEmpty
            ? catalogPage([], { page: 2, totalPages: 1, total: 9, hasPrevious: true })
            : catalogPage([catalogItem({ id: "d10", name: "Último" })], { page: 2, totalPages: 2, total: 10, hasPrevious: true }),
        };
      }
      return { data: catalogPage([catalogItem({ id: "d1", name: "Primeiro" })], { page: 1, totalPages: lastPageEmpty ? 1 : 2, total: lastPageEmpty ? 9 : 10, hasNext: !lastPageEmpty }) };
    });
    actions.getFavoriteIds.mockResolvedValue({ data: { destinationIds: ["d1", "d10"], touristSpotIds: [] } });
    actions.setFavorite.mockImplementation(async () => {
      lastPageEmpty = true;
      return { data: true };
    });
    render(<FavoritesPage />);

    await userEvent.click(await section("Destinos").findByRole("button", { name: "Próxima" }));
    await userEvent.click(await section("Destinos").findByRole("button", { name: "Remover Último dos favoritos" }));

    expect(await section("Destinos").findByRole("link", { name: "Primeiro" })).toBeTruthy();
    expect(section("Destinos").queryByText("Nenhum destino salvo")).toBeNull();
    expect(actions.listFavorites).toHaveBeenLastCalledWith("destinations", 1);
  });
});
