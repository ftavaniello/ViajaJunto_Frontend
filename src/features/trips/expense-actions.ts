"use server";

import { api, isApiError } from "@/lib/api";
import { getSessionToken } from "@/lib/auth/session";

export type Share = { userId: string; amount: number };
export type Expense = { id: string; payerId: string; amount: number; description: string; category: string | null; spentOn: string | null; splitType: "EQUAL" | "EXACT"; shares: Share[] };
export type Person = { id: string; name: string };
export type Balance = { currency: string; total: number; balances: { userId: string; name: string; paid: number; owed: number; net: number }[]; settlements: { from: string; to: string; fromName: string; toName: string; amount: number }[] };
type Page<T> = { data: T[]; meta: { hasNext: boolean; hasPrevious: boolean; totalPages: number; page: number } };
type Result<T> = { data: T; error?: never } | { data?: never; error: string };
export type ExpenseInput = { tripId: string; payerId: string; amount: number; description: string; category: string; spentOn: string; splitType: "EQUAL" | "EXACT"; participantIds: string[]; shares: Share[] };
async function token() { const value = await getSessionToken(); if (!value) throw new Error("Sessão expirada"); return value; }
function message(error: unknown) {
  if (isApiError(error)) {
    if (error.status === 401) return "Sua sessão expirou. Entre novamente.";
    if (error.status === 403) return "Você não tem permissão para alterar as despesas.";
    if (error.status === 404) return "Viagem ou despesa indisponível.";
    if (error.status === 400 || error.status === 422) return "Confira os dados, os participantes e os valores da divisão.";
    if (error.kind === "network" || error.kind === "timeout") return error.message;
  }
  if (error instanceof Error && error.message === "Sessão expirada") return "Sua sessão expirou. Entre novamente.";
  return "Não foi possível concluir a operação. Tente novamente.";
}
export async function getExpenses(tripId: string, page: number): Promise<Result<Page<Expense>>> {
  try { return { data: await api.get<Page<Expense>>(`/trip-expenses?${new URLSearchParams({ tripId, page: String(page), limit: "10" })}`, { token: await token() }) }; }
  catch (error) { return { error: message(error) }; }
}
export async function getExpenseBalance(tripId: string): Promise<Result<Balance>> {
  try { return { data: await api.get<Balance>(`/trips/${encodeURIComponent(tripId)}/expenses/balance`, { token: await token() }) }; }
  catch (error) { return { error: message(error) }; }
}
export async function getExpensePeople(tripId: string, creatorId: string): Promise<Result<Person[]>> {
  try {
    const auth = await token(); const ids = [creatorId]; let page = 1;
    while (true) {
      const result = await api.get<Page<{ userId: string }>>(`/trip-members?${new URLSearchParams({ tripId, page: String(page), limit: "100" })}`, { token: auth });
      ids.push(...result.data.map((item) => item.userId)); if (!result.meta.hasNext) break; page++;
    }
    const people = await Promise.all([...new Set(ids)].map(async (id) => ({ id, name: (await api.get<{ name: string }>(`/users/${encodeURIComponent(id)}`, { token: auth })).name })));
    return { data: people };
  } catch (error) { return { error: message(error) }; }
}
export async function saveExpense(input: ExpenseInput, id?: string): Promise<Result<true>> {
  if (!input.description.trim() || input.description.trim().length > 200 || !Number.isFinite(input.amount) || input.amount <= 0 || input.amount > 1000000000 || Math.abs(input.amount * 100 - Math.round(input.amount * 100)) > 0.00001) return { error: "Informe uma descrição e um valor válido com até duas casas decimais." };
  if (!input.payerId || input.participantIds.length === 0) return { error: "Escolha quem pagou e ao menos uma pessoa para a divisão." };
  if (input.splitType === "EXACT" && (input.shares.some((share) => !Number.isFinite(share.amount) || share.amount < 0 || Math.abs(share.amount * 100 - Math.round(share.amount * 100)) > 0.00001) || input.shares.reduce((sum, share) => sum + Math.round(share.amount * 100), 0) !== Math.round(input.amount * 100))) return { error: "Os valores individuais devem ser válidos e somar o valor da despesa." };
  try {
    const auth = await token();
    const data = { payerId: input.payerId, amount: input.amount, description: input.description.trim(), category: input.category || undefined, spentOn: input.spentOn || undefined, splitType: input.splitType, ...(input.splitType === "EQUAL" ? { participantIds: input.participantIds } : { shares: input.shares }) };
    if (id) await api.patch(`/trip-expenses/${encodeURIComponent(id)}`, data, { token: auth });
    else await api.post("/trip-expenses", { ...data, tripId: input.tripId }, { token: auth });
    return { data: true };
  } catch (error) { return { error: message(error) }; }
}
export async function deleteExpense(id: string): Promise<Result<true>> {
  try { await api.delete(`/trip-expenses/${encodeURIComponent(id)}`, { token: await token() }); return { data: true }; }
  catch (error) { return { error: message(error) }; }
}
