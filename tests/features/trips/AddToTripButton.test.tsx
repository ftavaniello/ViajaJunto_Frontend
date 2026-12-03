// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { actions, favorites } = vi.hoisted(() => ({
  actions: { listEditableTrips: vi.fn(), addToTrip: vi.fn() },
  favorites: { getFavoriteIds: vi.fn(), setFavorite: vi.fn(), listFavorites: vi.fn() },
}));
vi.mock("@/features/trips/add-to-trip-actions", () => actions);
vi.mock("@/features/favorites/actions", () => favorites);

const { FavoritesProvider } = await import("@/features/favorites/FavoritesProvider");
const { AddToTripButton } = await import("@/features/trips/AddToTripButton");

const trips = [
  { id: "t1", name: "Serra Gaúcha", startDate: "2026-12-10", endDate: "2026-12-15" },
  { id: "t2", name: "Litoral", startDate: null, endDate: null },
];

function renderButton(kind: "destinations" | "tourist-spots" = "tourist-spots") {
  return render(
    <FavoritesProvider>
      <AddToTripButton kind={kind} id="p1" name="Lago Negro" />
    </FavoritesProvider>,
  );
}

beforeEach(() => {
  // jsdom has no <dialog> modal support.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
  favorites.getFavoriteIds.mockResolvedValue({ data: { destinationIds: [], touristSpotIds: [] } });
  actions.listEditableTrips.mockResolvedValue({ data: trips });
});

afterEach(() => { vi.clearAllMocks(); });

describe("AddToTripButton", () => {
  it("não aparece para visitantes", async () => {
    favorites.getFavoriteIds.mockResolvedValue({ error: "sem sessão" });
    renderButton();
    await Promise.resolve();
    expect(screen.queryByRole("button", { name: /adicionar lago negro a uma viagem/i })).toBeNull();
  });

  it("adiciona o lugar à viagem escolhida e mostra link para ela", async () => {
    actions.addToTrip.mockResolvedValue({ data: { status: "added", addedDestination: false } });
    renderButton();
    await userEvent.click(await screen.findByRole("button", { name: "Adicionar Lago Negro a uma viagem" }));
    await userEvent.click(await screen.findByRole("radio", { name: /Serra Gaúcha/ }));
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(actions.addToTrip).toHaveBeenCalledWith({ tripId: "t1", kind: "tourist-spots", placeId: "p1", includeDestination: false });
    expect(await screen.findByText(/Lago Negro foi adicionado a Serra Gaúcha/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ver viagem" }).getAttribute("href")).toBe("/minhas-viagens/t1");
  });

  it("pede confirmação para adicionar o destino junto", async () => {
    actions.addToTrip
      .mockResolvedValueOnce({ data: { status: "needs-destination", destinationName: "Gramado" } })
      .mockResolvedValueOnce({ data: { status: "added", addedDestination: true } });
    renderButton();
    await userEvent.click(await screen.findByRole("button", { name: "Adicionar Lago Negro a uma viagem" }));
    await userEvent.click(await screen.findByRole("radio", { name: /Litoral/ }));
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(await screen.findByText(/fica em Gramado/)).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Adicionar os dois" }));

    expect(actions.addToTrip).toHaveBeenLastCalledWith({ tripId: "t2", kind: "tourist-spots", placeId: "p1", includeDestination: true });
    expect(await screen.findByText(/Gramado e Lago Negro foram adicionados a Litoral/)).toBeTruthy();
  });

  it("avisa quando o lugar já está no roteiro", async () => {
    actions.addToTrip.mockResolvedValue({ data: { status: "already" } });
    renderButton("destinations");
    await userEvent.click(await screen.findByRole("button", { name: "Adicionar Lago Negro a uma viagem" }));
    await userEvent.click(await screen.findByRole("radio", { name: /Serra Gaúcha/ }));
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByText(/já está no roteiro de Serra Gaúcha/)).toBeTruthy();
  });

  it("orienta quando não há viagens editáveis", async () => {
    actions.listEditableTrips.mockResolvedValue({ data: [] });
    renderButton();
    await userEvent.click(await screen.findByRole("button", { name: "Adicionar Lago Negro a uma viagem" }));
    expect(await screen.findByText(/não tem viagens em andamento/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ir para minhas viagens" }).getAttribute("href")).toBe("/minhas-viagens");
  });
});
