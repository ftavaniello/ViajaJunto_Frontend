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
  it("cria viagem com a cor escolhida", async () => {
    const user = userEvent.setup(); render(<TripsPage />);
    await screen.findByText("Você ainda não tem viagens");
    await user.click(screen.getByRole("button", { name: "Criar viagem" }));
    const dialog = screen.getByRole("dialog", { name: "Criar viagem" });
    const colors = within(dialog).getByRole("group", { name: "Cor da viagem" });
    expect((within(colors).getByRole("radio", { name: "Sem cor" }) as HTMLInputElement).checked).toBe(true);
    await user.type(within(dialog).getByRole("textbox", { name: "Nome da viagem" }), "Serra");
    await user.click(within(colors).getByRole("radio", { name: "Verde" }));
    expect(within(colors).getByText("Selecionada: Verde")).toBeTruthy();
    await user.click(within(dialog).getByRole("button", { name: "Criar viagem" }));
    await waitFor(() => expect(mocks.createTrip).toHaveBeenCalledWith(expect.objectContaining({ name: "Serra", color: "GREEN" })));
  });
  it("marca com a cor só as viagens que têm uma", async () => {
    const trip = { id: "a", name: "Serra", description: null, startDate: null, endDate: null, status: "PLANNING", role: "OWNER", createdBy: "u", currency: "BRL" };
    mocks.listTrips.mockResolvedValue({ data: { ...empty, data: [{ ...trip, color: "GREEN" }, { ...trip, id: "b", name: "Praia", color: null }] } });
    render(<TripsPage />);
    const tagged = (await screen.findByRole("link", { name: "Serra" })).closest("article")!;
    const plain = screen.getByRole("link", { name: "Praia" }).closest("article")!;
    expect(tagged.className).toMatch(/GREEN/);
    expect(plain.className).not.toMatch(/tagged/);
  });
  it("mostra o status de cada viagem num selo com a cor do status", async () => {
    const trip = { id: "a", name: "Serra", description: null, startDate: null, endDate: null, status: "PLANNING", role: "OWNER", createdBy: "u", currency: "BRL" };
    mocks.listTrips.mockResolvedValue({ data: { ...empty, data: [trip, { ...trip, id: "b", name: "Praia", status: "CONFIRMED" }] } });
    render(<TripsPage />);
    const planning = (await screen.findByRole("link", { name: "Serra" })).closest("article")!;
    const confirmed = screen.getByRole("link", { name: "Praia" }).closest("article")!;
    expect(within(planning).getByText("Em planejamento").dataset.status).toBe("PLANNING");
    expect(within(confirmed).getByText("Confirmada").dataset.status).toBe("CONFIRMED");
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
