// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
const mocks = vi.hoisted(() => ({ getItinerary: vi.fn(), listPlaces: vi.fn(), saveStop: vi.fn(), saveActivity: vi.fn(), removeItineraryItem: vi.fn(), reorderStops: vi.fn() }));
vi.mock("@/features/trips/itinerary-actions", () => mocks);
import { Itinerary } from "@/features/trips/Itinerary";
const stop = { id: "s", destinationId: "d", name: "Gramado", arrival: null, departure: null, description: null, order: 1, activities: [], activitiesError: false };
beforeEach(() => { vi.resetAllMocks(); mocks.getItinerary.mockResolvedValue({ data: [stop] }); mocks.listPlaces.mockResolvedValue({ data: [{ id: "p", name: "Lago Negro" }] }); mocks.saveActivity.mockResolvedValue({ data: true }); mocks.removeItineraryItem.mockResolvedValue({ data: true }); });

describe("roteiro", () => {
  it("permite adicionar atividade e atualiza o roteiro", async () => {
    const user = userEvent.setup(); render(<Itinerary tripId="t" currency="BRL" canEdit />);
    await user.click(await screen.findByRole("button", { name: /Adicionar atividade/ }));
    const dialog = screen.getByRole("dialog", { name: "Adicionar atividade" });
    await user.selectOptions(await within(dialog).findByLabelText("Ponto turístico"), "p");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mocks.saveActivity).toHaveBeenCalledWith(expect.objectContaining({ stopId: "s", touristSpotId: "p" })));
    await waitFor(() => expect(mocks.getItinerary).toHaveBeenCalledTimes(2));
  });
  it("pede confirmação antes de remover destino", async () => {
    const user = userEvent.setup(); render(<Itinerary tripId="t" currency="BRL" canEdit />);
    await user.click(await screen.findByRole("button", { name: "Remover" }));
    const dialog = screen.getByRole("dialog", { name: "Remover do roteiro" });
    expect(mocks.removeItineraryItem).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "Remover" }));
    await waitFor(() => expect(mocks.removeItineraryItem).toHaveBeenCalledWith("stop", "s"));
  });
  it("oculta ações de edição para visualizador", async () => {
    render(<Itinerary tripId="t" currency="BRL" canEdit={false} />);
    expect(await screen.findByText("Gramado")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Adicionar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Remover" })).toBeNull();
  });
});
