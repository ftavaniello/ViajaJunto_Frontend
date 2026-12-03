// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({ createTrip: vi.fn(), joinTrip: vi.fn(), listTrips: vi.fn() }));
vi.mock("@/features/trips/actions", () => mocks);
import { TripsPage } from "@/features/trips/TripsPage";

const empty = { data: [], meta: { page: 1, totalPages: 1, hasNext: false, hasPrevious: false } };
beforeEach(() => { vi.resetAllMocks(); mocks.listTrips.mockResolvedValue({ data: empty }); mocks.createTrip.mockResolvedValue({ data: { id: "t" } }); mocks.joinTrip.mockResolvedValue({ data: { id: "t" } }); });

describe("minhas viagens", () => {
  it("filtra viagens por status", async () => {
    const user = userEvent.setup(); render(<TripsPage />);
    await screen.findByText("Você ainda não tem viagens");
    await user.click(screen.getByRole("button", { name: "Concluída" }));
    await waitFor(() => expect(mocks.listTrips).toHaveBeenCalledWith("COMPLETED", 1));
    expect(await screen.findByText("Nenhuma viagem neste status")).toBeTruthy();
  });
  it("cria viagem e atualiza a lista", async () => {
    const user = userEvent.setup(); render(<TripsPage />);
    await screen.findByText("Você ainda não tem viagens");
    await user.click(screen.getByRole("button", { name: "Criar viagem" }));
    const dialog = screen.getByRole("dialog", { name: "Criar viagem" });
    await user.type(within(dialog).getByRole("textbox", { name: "Nome da viagem" }), "Serra");
    await user.click(within(dialog).getByRole("button", { name: "Criar viagem" }));
    await waitFor(() => expect(mocks.createTrip).toHaveBeenCalledWith(expect.objectContaining({ name: "Serra" })));
    expect(await screen.findByText("Viagem criada com sucesso.")).toBeTruthy();
    await waitFor(() => expect(mocks.listTrips).toHaveBeenCalledTimes(2));
  });
  it("mantém o diálogo aberto quando o código falha", async () => {
    mocks.joinTrip.mockResolvedValue({ error: "Código inválido." });
    const user = userEvent.setup(); render(<TripsPage />);
    await user.click(screen.getByRole("button", { name: "Entrar com código" }));
    const dialog = screen.getByRole("dialog", { name: "Entrar com código" });
    await user.type(within(dialog).getByRole("textbox", { name: "Código de convite" }), "ABC12345");
    await user.click(within(dialog).getByRole("button", { name: "Entrar na viagem" }));
    expect((await within(dialog).findByRole("alert")).textContent).toContain("Código inválido.");
  });
});
