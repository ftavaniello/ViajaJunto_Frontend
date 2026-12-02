"use server";

import { api, isApiError } from "@/lib/api";
import { getSessionToken } from "@/lib/auth/session";

export type BudgetSummary = {
  currency: string; totalValue: number | null; planned: number; remaining: number | null;
  spent: number; remainingAfterSpent: number | null; overBudget: boolean;
  activityCount: number; unpricedActivities: number;
  byCategory: { category: string; planned: number; spent: number; count: number }[];
};
type Result<T> = { data: T; error?: never } | { data?: never; error: string };
type BudgetRecord = { id: string; tripId: string };
type BudgetPage = { data: BudgetRecord[]; meta: { hasNext: boolean } };

async function token() {
  const value = await getSessionToken();
  if (!value) throw new Error("Sessão expirada");
  return value;
}
function message(error: unknown) {
  if (isApiError(error)) {
    if (error.status === 401) return "Sua sessão expirou. Entre novamente.";
    if (error.status === 403) return "Você não tem permissão para alterar o orçamento.";
    if (error.status === 404) return "Viagem ou orçamento não encontrado, ou acesso indisponível.";
    if (error.status === 409) return "O orçamento já foi criado. Atualize a página e tente novamente.";
    if (error.status === 400 || error.status === 422) return "Confira o valor informado e tente novamente.";
    if (error.kind === "network" || error.kind === "timeout") return error.message;
  }
  if (error instanceof Error && error.message === "Sessão expirada") return "Sua sessão expirou. Entre novamente.";
  return "Não foi possível concluir a operação. Tente novamente.";
}

export async function getBudget(tripId: string): Promise<Result<BudgetSummary>> {
  try { return { data: await api.get<BudgetSummary>(`/trips/${encodeURIComponent(tripId)}/budget/summary`, { token: await token() }) }; }
  catch (error) { return { error: message(error) }; }
}

export async function saveBudget(tripId: string, amount: string, exists: boolean): Promise<Result<true>> {
  const normalized = amount.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized) || !Number.isFinite(Number(normalized))) return { error: "Informe um valor não negativo com até duas casas decimais." };
  try {
    const auth = await token();
    const totalValue = Number(normalized);
    if (!exists) {
      await api.post("/budgets", { tripId, totalValue }, { token: auth });
    } else {
      let page = 1;
      let budget: BudgetRecord | undefined;
      while (!budget) {
        const result = await api.get<BudgetPage>(`/budgets?page=${page}&limit=100`, { token: auth });
        budget = result.data.find((item) => item.tripId === tripId);
        if (!result.meta.hasNext) break;
        page++;
      }
      if (!budget) return { error: "Orçamento não encontrado. Atualize a página e tente novamente." };
      await api.patch(`/budgets/${encodeURIComponent(budget.id)}`, { totalValue }, { token: auth });
    }
    return { data: true };
  } catch (error) { return { error: message(error) }; }
}
