// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({ update: vi.fn(), refresh: vi.fn() }));
vi.mock("@/features/trips/actions", () => ({ updateTripStatus: mocks.update }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
import { TripStatusControl } from "@/features/trips/TripStatusControl";

beforeEach(() => { vi.resetAllMocks(); mocks.update.mockResolvedValue({ data: { status: "COMPLETED" } }); });

describe("alteração de status", () => {
  it("salva o status concluído e atualiza a página", async () => {
    const user = userEvent.setup();
    render(<TripStatusControl tripId="trip" status="PLANNING" />);
    await user.click(screen.getByRole("button", { name: "Alterar status" }));
    const dialog = screen.getByRole("dialog", { name: "Alterar status da viagem" });
    await user.click(within(dialog).getByRole("radio", { name: "Concluída" }));
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith("trip", "COMPLETED"));
    expect(mocks.refresh).toHaveBeenCalledOnce();
    expect(screen.queryByText("Status atualizado.")).toBeNull();
  });
  it("mostra erro sem fechar o diálogo", async () => {
    mocks.update.mockResolvedValue({ error: "Não foi possível alterar." });
    const user = userEvent.setup();
    render(<TripStatusControl tripId="trip" status="PLANNING" />);
    await user.click(screen.getByRole("button", { name: "Alterar status" }));
    const dialog = screen.getByRole("dialog", { name: "Alterar status da viagem" });
    await user.click(within(dialog).getByRole("radio", { name: "Concluída" }));
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    expect((await within(dialog).findByRole("alert")).textContent).toContain("Não foi possível alterar.");
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
