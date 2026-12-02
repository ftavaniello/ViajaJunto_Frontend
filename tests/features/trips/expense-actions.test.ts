import { beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: mock, isApiError: (error: unknown) => typeof error === "object" && error !== null && "status" in error }));
vi.mock("@/lib/auth/session", () => ({ getSessionToken: mock.token }));
import { deleteExpense, getExpenseBalance, getExpensePeople, getExpenses, saveExpense, type ExpenseInput } from "@/features/trips/expense-actions";

const input: ExpenseInput = { tripId: "trip 1", payerId: "ana", amount: 30, description: " Almoço ", category: "", spentOn: "", splitType: "EQUAL", participantIds: ["ana", "bia"], shares: [] };

beforeEach(() => { vi.resetAllMocks(); mock.token.mockResolvedValue("token"); });

describe("ações de despesas", () => {
  it("consulta a lista e o saldo da viagem autenticada", async () => {
    mock.get.mockResolvedValue({ data: [] });
    await getExpenses("trip 1", 2);
    await getExpenseBalance("trip 1");
    expect(mock.get).toHaveBeenNthCalledWith(1, "/trip-expenses?tripId=trip+1&page=2&limit=10", { token: "token" });
    expect(mock.get).toHaveBeenNthCalledWith(2, "/trips/trip%201/expenses/balance", { token: "token" });
  });

  it("busca todas as páginas de participantes e inclui o criador uma vez", async () => {
    mock.get.mockImplementation(async (url: string) => {
      if (url.includes("page=1")) return { data: [{ userId: "ana" }, { userId: "bia" }], meta: { hasNext: true } };
      if (url.includes("page=2")) return { data: [{ userId: "bia" }, { userId: "caio" }], meta: { hasNext: false } };
      return { name: url.split("/").pop() };
    });
    expect(await getExpensePeople("trip", "ana")).toEqual({ data: [{ id: "ana", name: "ana" }, { id: "bia", name: "bia" }, { id: "caio", name: "caio" }] });
    expect(mock.get).toHaveBeenCalledTimes(5);
  });

  it("cria despesa com divisão igual e participantes selecionados", async () => {
    expect(await saveExpense(input)).toEqual({ data: true });
    expect(mock.post).toHaveBeenCalledWith("/trip-expenses", { tripId: "trip 1", payerId: "ana", amount: 30, description: "Almoço", category: undefined, spentOn: undefined, splitType: "EQUAL", participantIds: ["ana", "bia"] }, { token: "token" });
  });

  it("edita divisão exata comparando os valores em centavos", async () => {
    const exact: ExpenseInput = { ...input, amount: 0.3, splitType: "EXACT", shares: [{ userId: "ana", amount: 0.1 }, { userId: "bia", amount: 0.2 }] };
    expect(await saveExpense(exact, "despesa/1")).toEqual({ data: true });
    expect(mock.patch).toHaveBeenCalledWith("/trip-expenses/despesa%2F1", expect.objectContaining({ splitType: "EXACT", shares: exact.shares }), { token: "token" });
  });

  it.each([0, -1, 1.001, Number.NaN, 1000000001])("rejeita valor inválido %s antes da chamada", async (amount) => {
    expect(await saveExpense({ ...input, amount })).toHaveProperty("error");
    expect(mock.post).not.toHaveBeenCalled();
  });

  it("rejeita divisão exata que não soma o total", async () => {
    const result = await saveExpense({ ...input, splitType: "EXACT", shares: [{ userId: "ana", amount: 29 }] });
    expect(result).toEqual({ error: "Os valores individuais devem ser válidos e somar o valor da despesa." });
    expect(mock.post).not.toHaveBeenCalled();
  });

  it("exige pessoas na divisão", async () => {
    expect(await saveExpense({ ...input, participantIds: [] })).toHaveProperty("error");
    expect(mock.post).not.toHaveBeenCalled();
  });

  it("informa falta de permissão sem indicar sucesso", async () => {
    mock.delete.mockRejectedValue({ status: 403 });
    expect(await deleteExpense("1")).toEqual({ error: "Você não tem permissão para alterar as despesas." });
  });

  it("informa sessão expirada sem consultar a API", async () => {
    mock.token.mockResolvedValue(null);
    expect(await getExpenses("trip", 1)).toEqual({ error: "Sua sessão expirou. Entre novamente." });
    expect(mock.get).not.toHaveBeenCalled();
  });
});
