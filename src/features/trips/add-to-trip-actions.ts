"use server";

import { api, isApiError } from "@/lib/api";
import { getSessionToken } from "@/lib/auth/session";
import type { CatalogKind } from "@/features/explore/catalog";
import type { Trip } from "./types";

type Result<T> = { data: T; error?: never } | { data?: never; error: string };
type Page<T> = { data: T[]; meta: { hasNext: boolean } };
type StopRef = { id: string; destinationId: string };
type ActivityRef = { id: string; touristSpotId: string };

export type TripOption = Pick<Trip, "id" | "name" | "startDate" | "endDate">;
export type AddToTripOutcome =
  | { status: "added"; addedDestination: boolean }
  | { status: "already" }
  /** The spot's destination is not in the trip yet; ask before adding both. */
  | { status: "needs-destination"; destinationName: string };

const SESSION_EXPIRED = "Sua sessão expirou. Entre novamente.";

async function token() {
  const value = await getSessionToken();
  if (!value) throw new Error(SESSION_EXPIRED);
  return value;
}

function message(error: unknown) {
  if (isApiError(error)) {
    if (error.status === 401) return SESSION_EXPIRED;
    if (error.status === 403) return "Você não tem permissão para alterar o roteiro desta viagem.";
    if (error.status === 404) return "Esta viagem ou este lugar não está mais disponível.";
    if (error.kind === "network" || error.kind === "timeout") return error.message;
  }
  if (error instanceof Error && error.message === SESSION_EXPIRED) return SESSION_EXPIRED;
  return "Não foi possível concluir a operação. Tente novamente.";
}

async function all<T>(path: string, params: URLSearchParams, auth: string): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    params.set("page", String(page));
    params.set("limit", "100");
    const response = await api.get<Page<T>>(`${path}?${params}`, { token: auth });
    items.push(...response.data);
    if (!response.meta.hasNext) return items;
  }
}

/** Trips whose itinerary the user can change: not completed and not view-only. */
export async function listEditableTrips(): Promise<Result<TripOption[]>> {
  try {
    const trips = await all<Trip>("/trips", new URLSearchParams(), await token());
    return {
      data: trips
        .filter((trip) => trip.role !== "VIEWER" && trip.status !== "COMPLETED")
        .map(({ id, name, startDate, endDate }) => ({ id, name, startDate, endDate })),
    };
  } catch (error) { return { error: message(error) }; }
}

async function addStop(tripId: string, destinationId: string, auth: string): Promise<string> {
  const created = await api.post<Partial<StopRef> | undefined>("/trip-destinations", {
    tripId, destinationId, arrival: null, departure: null, description: null,
  }, { token: auth });
  if (created?.id) return created.id;
  const stops = await all<StopRef>("/trip-destinations", new URLSearchParams({ tripId }), auth);
  const stop = stops.find((item) => item.destinationId === destinationId);
  if (!stop) throw new Error("stop not found after creation");
  return stop.id;
}

/**
 * Adds a destination (as an itinerary stop) or a tourist spot (as an activity
 * in the stop of its destination) to a trip. Never duplicates an item already
 * in the itinerary. For a spot whose destination is not in the trip, it only
 * adds both when `includeDestination` is true.
 */
export async function addToTrip(input: {
  tripId: string; kind: CatalogKind; placeId: string; includeDestination?: boolean;
}): Promise<Result<AddToTripOutcome>> {
  if (!input.tripId) return { error: "Escolha uma viagem." };
  if (!input.placeId || (input.kind !== "destinations" && input.kind !== "tourist-spots")) return { error: "Lugar inválido." };
  try {
    const auth = await token();
    const stops = await all<StopRef>("/trip-destinations", new URLSearchParams({ tripId: input.tripId }), auth);

    if (input.kind === "destinations") {
      if (stops.some((stop) => stop.destinationId === input.placeId)) return { data: { status: "already" } };
      await addStop(input.tripId, input.placeId, auth);
      return { data: { status: "added", addedDestination: true } };
    }

    const spot = await api.get<{ destinationId?: string | null }>(`/tourist-spots/${encodeURIComponent(input.placeId)}`);
    if (!spot.destinationId) return { error: "Este ponto turístico não está ligado a um destino, então não pode entrar no roteiro." };

    let stopId = stops.find((stop) => stop.destinationId === spot.destinationId)?.id;
    let addedDestination = false;
    if (stopId) {
      const activities = await all<ActivityRef>("/trip-activities", new URLSearchParams({ tripDestinationId: stopId }), auth);
      if (activities.some((activity) => activity.touristSpotId === input.placeId)) return { data: { status: "already" } };
    } else if (!input.includeDestination) {
      const destination = await api.get<{ name: string }>(`/destinations/${encodeURIComponent(spot.destinationId)}`);
      return { data: { status: "needs-destination", destinationName: destination.name } };
    } else {
      stopId = await addStop(input.tripId, spot.destinationId, auth);
      addedDestination = true;
    }

    await api.post("/trip-activities", {
      tripDestinationId: stopId, touristSpotId: input.placeId,
      dateTime: null, durationMinutes: null, expectedCost: null, status: "PENDING",
    }, { token: auth });
    return { data: { status: "added", addedDestination } };
  } catch (error) { return { error: message(error) }; }
}
