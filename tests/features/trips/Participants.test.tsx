// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({ getParticipants: vi.fn(), getInviteCode: vi.fn(), changePermission: vi.fn(), removeParticipant: vi.fn() }));
vi.mock("@/features/trips/participant-actions", () => mocks);
import { Participants } from "@/features/trips/Participants";
const data = { creator: "Ana", members: [{ id: "m", userId: "u", name: "Bia", permission: "VIEWER" }], meta: { page: 1, totalPages: 1, hasNext: false, hasPrevious: false } };
beforeEach(() => { vi.resetAllMocks(); mocks.getParticipants.mockResolvedValue({ data }); mocks.changePermission.mockResolvedValue({ data: true }); mocks.removeParticipant.mockResolvedValue({ data: true }); });

describe("participantes", () => {
  it("permite ao criador alterar permissão e atualiza a lista", async () => {
    const user = userEvent.setup(); render(<Participants tripId="t" creatorId="c" isOwner />);
    await user.selectOptions(await screen.findByLabelText("Permissão de Bia"), "EDITOR");
    await waitFor(() => expect(mocks.changePermission).toHaveBeenCalledWith("m", "EDITOR"));
    expect(await screen.findByText("Permissão atualizada.")).toBeTruthy();
    await waitFor(() => expect(mocks.getParticipants).toHaveBeenCalledTimes(2));
  });
  it("exige confirmação para remover", async () => {
    const user = userEvent.setup(); render(<Participants tripId="t" creatorId="c" isOwner />);
    await user.click(await screen.findByRole("button", { name: "Remover Bia" }));
    const dialog = screen.getByRole("dialog", { name: "Remover participante" });
    expect(mocks.removeParticipant).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "Remover participante" }));
    await waitFor(() => expect(mocks.removeParticipant).toHaveBeenCalledWith("m"));
    expect(await screen.findByText("Participante removido.")).toBeTruthy();
  });
  it("não mostra gerenciamento nem convite para outros participantes", async () => {
    render(<Participants tripId="t" creatorId="c" isOwner={false} />);
    expect(await screen.findByText("Bia")).toBeTruthy();
    expect(screen.queryByLabelText("Permissão de Bia")).toBeNull();
    expect(screen.queryByRole("button", { name: /Remover/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Mostrar código de convite" })).toBeNull();
  });
  it("mostra iniciais, papel e o que cada papel permite", async () => {
    render(<Participants tripId="t" creatorId="c" isOwner={false} />);
    const list = await screen.findByRole("list", { name: "Participantes da viagem" });
    const [creator, member] = within(list).getAllByRole("listitem");
    expect(creator.textContent).toContain("A");
    expect(within(creator).getByText("Criador")).toBeTruthy();
    expect(within(creator).getByText("Criou a viagem e gerencia os participantes.")).toBeTruthy();
    expect(within(member).getByText("Visualizador")).toBeTruthy();
    expect(within(member).getByText("Pode consultar a viagem.")).toBeTruthy();
    expect(member.querySelector('[aria-hidden="true"]')?.textContent).toBe("B");
    expect(screen.getByText("2 pessoas nesta viagem")).toBeTruthy();
  });
  it("mostra o código de convite em destaque para o criador", async () => {
    mocks.getInviteCode.mockResolvedValue({ data: "SERRA234" });
    const user = userEvent.setup(); render(<Participants tripId="t" creatorId="c" isOwner />);
    const invite = screen.getByRole("region", { name: "Convidar pessoas" });
    await user.click(within(invite).getByRole("button", { name: "Mostrar código de convite" }));
    expect(await within(invite).findByText("SERRA234")).toBeTruthy();
    expect(within(invite).getByRole("button", { name: "Copiar código" })).toBeTruthy();
  });
  it("não mostra contagem quando a lista tem mais de uma página", async () => {
    mocks.getParticipants.mockResolvedValue({ data: { ...data, meta: { page: 1, totalPages: 2, hasNext: true, hasPrevious: false } } });
    render(<Participants tripId="t" creatorId="c" isOwner={false} />);
    expect(await screen.findByText("Página 1 de 2")).toBeTruthy();
    expect(screen.queryByText(/pessoas? nesta viagem/)).toBeNull();
  });
});
