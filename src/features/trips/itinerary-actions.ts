"use server";

import { api, isApiError } from "@/lib/api";
import { getSessionToken } from "@/lib/auth/session";

type Page<T> = { data: T[]; meta: { hasNext: boolean } };
type Result<T> = { data: T; error?: never } | { data?: never; error: string };
export type Place = { id: string; name: string };
export type Stop = { id: string; destinationId: string; arrival: string | null; departure: string | null; description: string | null; order: number | null; name: string | null; activities: Activity[]; activitiesError: boolean };
export type Activity = { id: string; touristSpotId: string; dateTime: string | null; durationMinutes: number | null; expectedCost: number | null; status: "PENDING" | "CONFIRMED" | "COMPLETED"; name: string | null };

async function token() { const value = await getSessionToken(); if (!value) throw new Error("Sessão expirada"); return value; }
function message(error: unknown) {
  if (isApiError(error)) {
    if (error.status === 401) return "Sua sessão expirou. Entre novamente.";
    if (error.status === 403) return "Você não tem permissão para alterar este roteiro.";
    if (error.status === 404) return "Item não encontrado ou acesso indisponível.";
    if (error.status === 422 || error.status === 400) return "Confira os dados informados e tente novamente.";
    if (error.kind === "network" || error.kind === "timeout") return error.message;
  }
  if (error instanceof Error && error.message === "Sessão expirada") return "Sua sessão expirou. Entre novamente.";
  return "Não foi possível concluir a operação. Tente novamente.";
}
async function all<T>(path: string, params: URLSearchParams, auth?: string): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  while (true) {
    params.set("page", String(page)); params.set("limit", "100");
    const response = await api.get<Page<T>>(`${path}?${params}`, auth ? { token: auth } : undefined);
    items.push(...response.data);
    if (!response.meta.hasNext) return items;
    page++;
  }
}
export async function getItinerary(tripId: string): Promise<Result<Stop[]>> {
  try {
    const auth = await token();
    const stops = await all<Omit<Stop, "name" | "activities" | "activitiesError">>("/trip-destinations", new URLSearchParams({ tripId }), auth);
    const data = await Promise.all(stops.map(async (stop) => {
      const [place, activityResult] = await Promise.allSettled([
        api.get<Place>(`/destinations/${encodeURIComponent(stop.destinationId)}`),
        all<Omit<Activity, "name">>("/trip-activities", new URLSearchParams({ tripDestinationId: stop.id }), auth),
      ]);
      const activities = activityResult.status === "fulfilled" ? await Promise.all(activityResult.value.map(async (activity) => {
        try { return { ...activity, name: (await api.get<Place>(`/tourist-spots/${encodeURIComponent(activity.touristSpotId)}`)).name }; }
        catch { return { ...activity, name: null }; }
      })) : [];
      return { ...stop, name: place.status === "fulfilled" ? place.value.name : null, activities, activitiesError: activityResult.status === "rejected" };
    }));
    return { data };
  } catch (error) { return { error: message(error) }; }
}
export async function listPlaces(kind: "destinations" | "tourist-spots", destinationId?: string): Promise<Result<Place[]>> {
  try { return { data: await all<Place>(`/${kind}`, new URLSearchParams(destinationId ? { destinationId } : {})) }; }
  catch (error) { return { error: message(error) }; }
}
export async function saveStop(input: { id?: string; tripId: string; destinationId: string; arrival: string; departure: string; description: string }): Promise<Result<true>> {
  if (!input.destinationId) return { error: "Escolha um destino." };
  if (input.arrival && input.departure && input.departure < input.arrival) return { error: "A saída não pode ser anterior à chegada." };
  try {
    const auth = await token();
    const data = { arrival: input.arrival || null, departure: input.departure || null, description: input.description.trim() || null };
    if (input.id) await api.patch(`/trip-destinations/${encodeURIComponent(input.id)}`, data, { token: auth });
    else await api.post("/trip-destinations", { tripId: input.tripId, destinationId: input.destinationId, ...data }, { token: auth });
    return { data: true };
  } catch (error) { return { error: message(error) }; }
}
export async function saveActivity(input: { id?: string; stopId: string; touristSpotId: string; dateTime: string; duration: string; cost: string; status: Activity["status"] }): Promise<Result<true>> {
  if (!input.touristSpotId) return { error: "Escolha um ponto turístico." };
  const duration = input.duration ? Number(input.duration) : null;
  const cost = input.cost ? Number(input.cost) : null;
  if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 10080)) return { error: "Informe uma duração entre 1 e 10080 minutos." };
  if (cost !== null && (!Number.isFinite(cost) || cost < 0)) return { error: "Informe um custo válido." };
  try {
    const auth = await token();
    const data = { dateTime: input.dateTime ? new Date(input.dateTime).toISOString() : null, durationMinutes: duration, expectedCost: cost, status: input.status };
    if (input.id) await api.patch(`/trip-activities/${encodeURIComponent(input.id)}`, data, { token: auth });
    else await api.post("/trip-activities", { tripDestinationId: input.stopId, touristSpotId: input.touristSpotId, ...data }, { token: auth });
    return { data: true };
  } catch (error) { return { error: message(error) }; }
}
export async function removeItineraryItem(kind: "stop" | "activity", id: string): Promise<Result<true>> {
  try { await api.delete(`/${kind === "stop" ? "trip-destinations" : "trip-activities"}/${encodeURIComponent(id)}`, { token: await token() }); return { data: true }; }
  catch (error) { return { error: message(error) }; }
}
export async function reorderStops(tripId: string, destinationIds: string[]): Promise<Result<true>> {
  try { await api.put(`/trips/${encodeURIComponent(tripId)}/destinations/order`, { destinationIds }, { token: await token() }); return { data: true }; }
  catch (error) { return { error: message(error) }; }
}
