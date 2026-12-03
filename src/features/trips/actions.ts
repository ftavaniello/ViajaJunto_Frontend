"use server";

import { api, isApiError } from "@/lib/api";
import { getSessionToken } from "@/lib/auth/session";
import type { Trip, TripColor, TripPage, TripStatus } from "./types";

type Result<T> = { data: T; error?: never } | { data?: never; error: string };

async function token() {
  const value = await getSessionToken();
  if (!value) throw new Error("Sua sessão expirou. Entre novamente.");
  return value;
}

function message(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 401) return "Sua sessão expirou. Entre novamente.";
    if (error.status === 404) return "Código de convite não encontrado.";
    if (error.status === 409) return "Você já participa desta viagem.";
    if (error.status === 422) return "Confira os dados informados e tente novamente.";
    if (error.kind === "network" || error.kind === "timeout") return error.message;
  }
  return error instanceof Error && error.message === "Sua sessão expirou. Entre novamente."
    ? error.message : "Não foi possível concluir a operação. Tente novamente.";
}

export async function listTrips(status: TripStatus | "", page: number): Promise<Result<TripPage>> {
  try {
    const params = new URLSearchParams({ page: String(page), limit: "9" });
    if (status) params.set("status", status);
    return { data: await api.get<TripPage>(`/trips?${params}`, { token: await token() }) };
  } catch (error) { return { error: message(error) }; }
}

export async function createTrip(input: { name: string; description: string; startDate: string; endDate: string; color?: TripColor | null }): Promise<Result<Trip>> {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 120) return { error: "Informe um nome com 2 a 120 caracteres." };
  if (input.description.length > 2000) return { error: "A descrição deve ter até 2.000 caracteres." };
  if (input.startDate && input.endDate && input.endDate < input.startDate) return { error: "A data final não pode ser anterior à data inicial." };
  try {
    return { data: await api.post<Trip>("/trips", {
      name, ...(input.description.trim() && { description: input.description.trim() }),
      ...(input.startDate && { startDate: input.startDate }), ...(input.endDate && { endDate: input.endDate }),
      ...(input.color && { color: input.color }),
    }, { token: await token() }) };
  } catch (error) { return { error: message(error) }; }
}

export async function joinTrip(code: string): Promise<Result<Trip>> {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-HJKMNP-Z2-9]{8}$/.test(normalized)) return { error: "Informe um código de convite válido com 8 caracteres." };
  try { return { data: await api.post<Trip>("/trips/join", { code: normalized }, { token: await token() }) }; }
  catch (error) { return { error: message(error) }; }
}

export async function updateTripStatus(id: string, status: TripStatus): Promise<Result<Trip>> {
  if (!id || !["PLANNING", "CONFIRMED", "COMPLETED"].includes(status)) return { error: "Selecione um status válido." };
  try { return { data: await api.patch<Trip>(`/trips/${encodeURIComponent(id)}`, { status }, { token: await token() }) }; }
  catch (error) {
    if (isApiError(error) && error.status === 403) return { error: "Somente quem criou a viagem pode alterar o status." };
    if (isApiError(error) && error.status === 404) return { error: "Esta viagem não está mais disponível." };
    return { error: message(error) };
  }
}

const colors: TripColor[] = ["BLUE", "TEAL", "GREEN", "YELLOW", "ORANGE", "RED", "PINK", "PURPLE"];

/** Changes the colour tag of a trip; null removes it. Only the creator can do this. */
export async function updateTripColor(id: string, color: TripColor | null): Promise<Result<Trip>> {
  if (!id || (color !== null && !colors.includes(color))) return { error: "Selecione uma cor válida." };
  try { return { data: await api.patch<Trip>(`/trips/${encodeURIComponent(id)}`, { color }, { token: await token() }) }; }
  catch (error) {
    if (isApiError(error) && error.status === 403) return { error: "Somente quem criou a viagem pode alterar a cor." };
    if (isApiError(error) && error.status === 404) return { error: "Esta viagem não está mais disponível." };
    return { error: message(error) };
  }
}
