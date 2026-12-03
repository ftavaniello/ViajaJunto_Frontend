// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { catalogItem } from "../../fixtures/explore";

const { actions } = vi.hoisted(() => ({
  actions: { getFavoriteIds: vi.fn(), setFavorite: vi.fn(), listFavorites: vi.fn() },
}));

vi.mock("@/features/favorites/actions", () => actions);

const { FavoritesProvider } = await import("@/features/favorites/FavoritesProvider");
const { FavoriteButton } = await import("@/features/favorites/FavoriteButton");
const { CatalogCard } = await import("@/features/explore/CatalogCard");

const ids = (destinationIds: string[] = [], touristSpotIds: string[] = []) => ({ data: { destinationIds, touristSpotIds } });

function renderButtons(onChange?: () => void) {
  return render(
    <FavoritesProvider onChange={onChange}>
      <FavoriteButton kind="destinations" id="d1" name="Gramado" />
      <FavoriteButton kind="tourist-spots" id="p1" name="Lago Negro" />
    </FavoritesProvider>,
  );
}

beforeEach(() => {
  actions.getFavoriteIds.mockResolvedValue(ids(["d1"]));
  actions.setFavorite.mockResolvedValue({ data: true });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("FavoritesProvider and FavoriteButton", () => {
  it("loads the ids once and marks what is already saved", async () => {
    renderButtons();

    expect(await screen.findByRole("button", { name: "Remover Gramado dos favoritos" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Salvar Lago Negro nos favoritos" }).textContent).toContain("Favoritar");
    expect(screen.getByRole("button", { name: "Remover Gramado dos favoritos" }).textContent).toContain("Favorito");
    expect(actions.getFavoriteIds).toHaveBeenCalledTimes(1);
  });

  it("shows no button outside a provider", () => {
    render(<FavoriteButton kind="destinations" id="d1" name="Gramado" />);

    expect(screen.queryByRole("button")).toBeNull();
    expect(actions.getFavoriteIds).not.toHaveBeenCalled();
  });

  it("shows no button for visitors or when the ids cannot be loaded", async () => {
    actions.getFavoriteIds.mockResolvedValue({ data: null });
    const { unmount } = renderButtons();
    await waitFor(() => expect(actions.getFavoriteIds).toHaveBeenCalled());
    expect(screen.queryByRole("button")).toBeNull();
    unmount();

    actions.getFavoriteIds.mockResolvedValue({ error: "Erro no servidor. Tente novamente mais tarde." });
    renderButtons();
    await waitFor(() => expect(actions.getFavoriteIds).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("saves a place, announces it and reports the change", async () => {
    const onChange = vi.fn();
    renderButtons(onChange);

    await userEvent.click(await screen.findByRole("button", { name: "Salvar Lago Negro nos favoritos" }));

    expect(actions.setFavorite).toHaveBeenCalledWith("tourist-spots", "p1", true);
    expect(await screen.findByRole("button", { name: "Remover Lago Negro dos favoritos" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Lago Negro foi salvo nos favoritos.");
    expect(onChange).toHaveBeenCalledWith("tourist-spots", "p1", true);
  });

  it("removes a saved place", async () => {
    const onChange = vi.fn();
    renderButtons(onChange);

    await userEvent.click(await screen.findByRole("button", { name: "Remover Gramado dos favoritos" }));

    expect(actions.setFavorite).toHaveBeenCalledWith("destinations", "d1", false);
    expect(await screen.findByRole("button", { name: "Salvar Gramado nos favoritos" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Gramado foi removido dos favoritos.");
    expect(onChange).toHaveBeenCalledWith("destinations", "d1", false);
  });

  it("disables the button while saving", async () => {
    let finish: (value: { data: true }) => void = () => {};
    actions.setFavorite.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderButtons();

    const button = await screen.findByRole("button", { name: "Salvar Lago Negro nos favoritos" });
    await userEvent.click(button);

    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    finish({ data: true });
    await screen.findByRole("button", { name: "Remover Lago Negro dos favoritos" });
  });

  it("keeps the state and shows the error when the backend refuses", async () => {
    const onChange = vi.fn();
    actions.setFavorite.mockResolvedValue({ error: "Este lugar não está mais disponível." });
    renderButtons(onChange);

    await userEvent.click(await screen.findByRole("button", { name: "Salvar Lago Negro nos favoritos" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Este lugar não está mais disponível.");
    expect(screen.getByRole("button", { name: "Salvar Lago Negro nos favoritos" })).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("clears the error on the next attempt", async () => {
    actions.setFavorite.mockResolvedValueOnce({ error: "Erro no servidor. Tente novamente mais tarde." });
    renderButtons();

    const button = await screen.findByRole("button", { name: "Salvar Lago Negro nos favoritos" });
    await userEvent.click(button);
    await screen.findByRole("alert");
    await userEvent.click(button);

    await screen.findByRole("button", { name: "Remover Lago Negro dos favoritos" });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows a generic error when the request itself fails", async () => {
    actions.setFavorite.mockRejectedValue(new Error("offline"));
    renderButtons();

    await userEvent.click(await screen.findByRole("button", { name: "Salvar Lago Negro nos favoritos" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Não foi possível atualizar os favoritos. Tente novamente.");
  });
});

describe("CatalogCard with favorites", () => {
  it("shows the favorite button in the footer, even without category or rating", async () => {
    const { container } = render(
      <FavoritesProvider>
        <CatalogCard item={catalogItem({ id: "d1", name: "Gramado" })} kind="destinations" />
      </FavoritesProvider>,
    );

    const button = await screen.findByRole("button", { name: "Remover Gramado dos favoritos" });
    expect(container.querySelector("article > div:last-child")?.contains(button)).toBe(true);
    // The card link still opens the place; the button is a separate action.
    expect(screen.getByRole("link", { name: "Gramado" }).getAttribute("href")).toBe("/explorar/destinos/d1");
  });
});
