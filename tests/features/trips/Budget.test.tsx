// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
const mocks = vi.hoisted(() => ({ getBudget: vi.fn(), saveBudget: vi.fn() }));
vi.mock("@/features/trips/budget-actions", () => mocks);
vi.mock("@/features/trips/Expenses", () => ({ Expenses: () => <div>Despesas da viagem</div> }));
import { Budget } from "@/features/trips/Budget";
const summary = { currency: "BRL", totalValue: 1000, planned: 250, remaining: 750, spent: 100, remainingAfterSpent: 900, overBudget: false, activityCount: 1, unpricedActivities: 0, byCategory: [{ category: "MUSEUM", planned: 250, spent: 100, count: 1 }] };
beforeEach(() => { vi.resetAllMocks(); mocks.getBudget.mockResolvedValue({ data: summary }); mocks.saveBudget.mockResolvedValue({ data: true }); });

describe("orçamento", () => {
  it("mostra valores, progresso e categoria", async () => {
    render(<Budget tripId="t" creatorId="c" canEdit />);
    expect(await screen.findByText("Museus")).toBeTruthy();
    expect(screen.getByText("25%")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("value")).toBe("25");
  });
  it("edita orçamento e atualiza o resumo", async () => {
    const user = userEvent.setup(); render(<Budget tripId="t" creatorId="c" canEdit />);
    await user.click(await screen.findByRole("button", { name: "Editar orçamento total" }));
    const dialog = screen.getByRole("dialog", { name: "Editar orçamento" });
    const field = within(dialog).getByRole("textbox", { name: "Valor total (BRL)" });
    await user.clear(field); await user.type(field, "1500,00");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mocks.saveBudget).toHaveBeenCalledWith("t", "1500,00", true));
    expect(await screen.findByText("Orçamento atualizado.")).toBeTruthy();
    await waitFor(() => expect(mocks.getBudget).toHaveBeenCalledTimes(2));
  });
  it("esconde edição de quem só pode visualizar", async () => {
    render(<Budget tripId="t" creatorId="c" canEdit={false} />);
    expect(await screen.findByText("Museus")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Editar orçamento total" })).toBeNull();
  });
  it("permite recuperar erro de carregamento", async () => {
    mocks.getBudget.mockResolvedValueOnce({ error: "Falha de conexão." });
    const user = userEvent.setup(); render(<Budget tripId="t" creatorId="c" canEdit />);
    await user.click(await screen.findByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Museus")).toBeTruthy();
  });
});
