// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mock = vi.hoisted(() => ({ getExpenses: vi.fn(), getExpenseBalance: vi.fn(), getExpensePeople: vi.fn(), saveExpense: vi.fn(), deleteExpense: vi.fn() }));
vi.mock("@/features/trips/expense-actions", () => mock);
import { Expenses } from "@/features/trips/Expenses";

const expense = { id: "expense-1", description: "Almoço", payerId: "ana", amount: 30, category: null, spentOn: null, splitType: "EQUAL", shares: [{ userId: "ana", amount: 15 }, { userId: "bia", amount: 15 }] };
const people = [{ id: "ana", name: "Ana" }, { id: "bia", name: "Bia" }];
const page = { data: [expense], meta: { page: 1, totalPages: 1, hasNext: false, hasPrevious: false } };
const balance = { currency: "BRL", total: 30, balances: [{ userId: "ana", name: "Ana", paid: 30, owed: 15, net: 15 }, { userId: "bia", name: "Bia", paid: 0, owed: 15, net: -15 }], settlements: [{ from: "bia", to: "ana", fromName: "Bia", toName: "Ana", amount: 15 }] };
const setup = (canEdit = true) => { const onChanged = vi.fn(); render(<Expenses tripId="trip" creatorId="ana" currency="BRL" canEdit={canEdit} onChanged={onChanged} />); return { onChanged, user: userEvent.setup() }; };

beforeEach(() => {
  vi.resetAllMocks();
  mock.getExpenses.mockResolvedValue({ data: page });
  mock.getExpenseBalance.mockResolvedValue({ data: balance });
  mock.getExpensePeople.mockResolvedValue({ data: people });
  mock.saveExpense.mockResolvedValue({ data: true });
  mock.deleteExpense.mockResolvedValue({ data: true });
});

describe("despesas da viagem", () => {
  it("destaca quem tem a receber e quem deve no acerto", async () => {
    setup(false);
    const receives = await screen.findByText("A receber");
    expect(receives.closest("p")?.dataset.state).toBe("receives");
    expect(receives.closest("p")?.textContent?.replace(/\s/g, " ")).toBe("A receber R$ 15,00");
    const owes = screen.getByText("Deve");
    expect(owes.closest("p")?.dataset.state).toBe("owes");
    expect(screen.getByText("Divisão igual")).toBeTruthy();
  });

  it("apresenta despesa, divisão e transferência sugerida", async () => {
    setup(false);
    expect(await screen.findByText("Almoço")).toBeTruthy();
    expect(screen.getByText(/Pago por Ana/)).toBeTruthy();
    expect(screen.getByText(/Bia → Ana/)).toBeTruthy();
    expect(screen.getByText(/o pagamento não é registrado aqui/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Adicionar despesa/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir" })).toBeNull();
  });

  it("salva uma despesa e atualiza os dados", async () => {
    const { user, onChanged } = setup();
    await user.click(await screen.findByRole("button", { name: /Adicionar despesa/ }));
    const dialog = screen.getByRole("dialog", { name: "Adicionar despesa" });
    await user.type(within(dialog).getByRole("textbox", { name: "Descrição" }), "Passeio");
    await user.type(within(dialog).getByRole("textbox", { name: "Valor (BRL)" }), "25,50");
    await user.click(within(dialog).getByLabelText("Bia"));
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mock.saveExpense).toHaveBeenCalledWith(expect.objectContaining({ description: "Passeio", amount: 25.5, participantIds: ["ana"], splitType: "EQUAL" }), undefined));
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
    await waitFor(() => expect(mock.getExpenses).toHaveBeenCalledTimes(2));
    expect(mock.getExpenseBalance).toHaveBeenCalledTimes(2);
  });

  it("mostra erro ao salvar e mantém o formulário aberto", async () => {
    mock.saveExpense.mockResolvedValue({ error: "Confira os valores da divisão." });
    const { user, onChanged } = setup();
    await user.click(await screen.findByRole("button", { name: /Adicionar despesa/ }));
    const dialog = screen.getByRole("dialog", { name: "Adicionar despesa" });
    await user.type(within(dialog).getByRole("textbox", { name: "Descrição" }), "Passeio");
    await user.type(within(dialog).getByRole("textbox", { name: "Valor (BRL)" }), "20");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    expect((await within(dialog).findByRole("alert")).textContent).toContain("Confira os valores da divisão.");
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("pede confirmação antes de excluir e atualiza os dados", async () => {
    const { user, onChanged } = setup();
    await user.click(await screen.findByRole("button", { name: "Excluir" }));
    let dialog = screen.getByRole("dialog", { name: "Excluir despesa" });
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(mock.deleteExpense).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Excluir" }));
    dialog = screen.getByRole("dialog", { name: "Excluir despesa" });
    await user.click(within(dialog).getByRole("button", { name: "Excluir despesa" }));
    await waitFor(() => expect(mock.deleteExpense).toHaveBeenCalledWith("expense-1"));
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
    await waitFor(() => expect(mock.getExpenses).toHaveBeenCalledTimes(2));
  });

  it("permite tentar novamente quando a lista falha", async () => {
    mock.getExpenses.mockResolvedValueOnce({ error: "Falha de conexão" });
    const { user } = setup();
    expect(await screen.findByText("Não foi possível carregar as despesas")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Almoço")).toBeTruthy();
  });
});
