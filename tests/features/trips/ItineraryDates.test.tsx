// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({ getItinerary: vi.fn(), listPlaces: vi.fn(), saveStop: vi.fn(), saveActivity: vi.fn(), removeItineraryItem: vi.fn(), reorderStops: vi.fn() }));
vi.mock("@/features/trips/itinerary-actions", () => mocks);
import { Itinerary } from "@/features/trips/Itinerary";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getItinerary.mockResolvedValue({ data: [] });
  mocks.listPlaces.mockResolvedValue({ data: [{ id: "gramado", name: "Gramado" }] });
});

it("explica o período permitido quando o destino está fora das datas da viagem", async () => {
  const user = userEvent.setup();
  render(<Itinerary tripId="trip" currency="BRL" canEdit startDate="2026-11-01" endDate="2026-11-30" />);
  await user.click(screen.getByRole("button", { name: /Adicionar destino/ }));
  const dialog = screen.getByRole("dialog", { name: "Adicionar destino" });
  await user.selectOptions(await within(dialog).findByLabelText("Destino"), "gramado");
  await user.type(within(dialog).getByLabelText("Chegada"), "2026-12-02");
  await user.type(within(dialog).getByLabelText("Saída"), "2026-12-03");
  await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
  expect((await within(dialog).findByRole("alert")).textContent).toContain("de 01/11/2026 a 30/11/2026");
  expect(mocks.saveStop).not.toHaveBeenCalled();
});
