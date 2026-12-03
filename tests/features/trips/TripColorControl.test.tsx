// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({ update: vi.fn(), refresh: vi.fn() }));
vi.mock("@/features/trips/actions", () => ({ updateTripColor: mocks.update }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
import { TripColorControl } from "@/features/trips/TripColorControl";

beforeEach(() => { vi.resetAllMocks(); mocks.update.mockResolvedValue({ data: { color: "PURPLE" } }); });

async function open(color: "GREEN" | null = "GREEN") {
  const user = userEvent.setup();
  render(<TripColorControl tripId="trip" color={color} />);
  await user.click(screen.getByRole("button", { name: "Alterar cor" }));
  return { user, dialog: screen.getByRole("dialog", { name: "Alterar cor da viagem" }) };
}

describe("cor da viagem", () => {
  it("começa com a cor atual e salva a nova cor", async () => {
    const { user, dialog } = await open();
    expect((within(dialog).getByRole("radio", { name: "Verde" }) as HTMLInputElement).checked).toBe(true);
    await user.click(within(dialog).getByRole("radio", { name: "Roxo" }));
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith("trip", "PURPLE"));
    expect(mocks.refresh).toHaveBeenCalledOnce();
    expect(screen.queryByRole("status")).toBeNull();
  });
  it("remove a cor", async () => {
    const { user, dialog } = await open();
    await user.click(within(dialog).getByRole("radio", { name: "Sem cor" }));
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith("trip", null));
  });
  it("não chama a API quando a cor não mudou", async () => {
    const { user, dialog } = await open(null);
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    expect(mocks.update).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("mostra erro sem fechar o diálogo", async () => {
    mocks.update.mockResolvedValue({ error: "Somente quem criou a viagem pode alterar a cor." });
    const { user, dialog } = await open();
    await user.click(within(dialog).getByRole("radio", { name: "Azul" }));
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    expect((await within(dialog).findByRole("alert")).textContent).toContain("Somente quem criou");
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
