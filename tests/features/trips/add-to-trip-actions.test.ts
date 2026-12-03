import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: mocks, isApiError: (error: unknown) => typeof error === "object" && error !== null && "status" in error }));
vi.mock("@/lib/auth/session", () => ({ getSessionToken: mocks.token }));
import { addToTrip, listEditableTrips } from "@/features/trips/add-to-trip-actions";

const page = <T,>(data: T[]) => ({ data, meta: { hasNext: false } });

/** Routes GET calls by path prefix. */
function routes(map: Record<string, unknown>) {
  mocks.get.mockImplementation(async (path: string) => {
    const key = Object.keys(map).find((prefix) => path.startsWith(prefix));
    if (!key) throw new Error(`unexpected GET ${path}`);
    return map[key];
  });
}

beforeEach(() => { vi.resetAllMocks(); mocks.token.mockResolvedValue("jwt"); });

describe("listEditableTrips", () => {
  it("lista só viagens não concluídas em que o usuário pode editar", async () => {
    routes({ "/trips": page([
      { id: "a", name: "Serra", role: "OWNER", status: "PLANNING", startDate: null, endDate: null },
      { id: "b", name: "Praia", role: "VIEWER", status: "PLANNING", startDate: null, endDate: null },
      { id: "c", name: "Antiga", role: "EDITOR", status: "COMPLETED", startDate: null, endDate: null },
      { id: "d", name: "Sul", role: "EDITOR", status: "CONFIRMED", startDate: "2026-12-01", endDate: null },
    ]) });
    expect(await listEditableTrips()).toEqual({ data: [
      { id: "a", name: "Serra", startDate: null, endDate: null },
      { id: "d", name: "Sul", startDate: "2026-12-01", endDate: null },
    ] });
  });

  it("informa sessão expirada sem token", async () => {
    mocks.token.mockResolvedValue(null);
    expect(await listEditableTrips()).toEqual({ error: "Sua sessão expirou. Entre novamente." });
  });
});

describe("addToTrip com destino", () => {
  it("adiciona o destino como parada do roteiro", async () => {
    routes({ "/trip-destinations": page([]) });
    mocks.post.mockResolvedValue({ id: "s1" });
    expect(await addToTrip({ tripId: "t", kind: "destinations", placeId: "d1" })).toEqual({ data: { status: "added", addedDestination: true } });
    expect(mocks.post).toHaveBeenCalledWith("/trip-destinations", { tripId: "t", destinationId: "d1", arrival: null, departure: null, description: null }, { token: "jwt" });
  });

  it("não duplica destino que já está no roteiro", async () => {
    routes({ "/trip-destinations": page([{ id: "s1", destinationId: "d1" }]) });
    expect(await addToTrip({ tripId: "t", kind: "destinations", placeId: "d1" })).toEqual({ data: { status: "already" } });
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("explica quando falta permissão", async () => {
    routes({ "/trip-destinations": page([]) });
    mocks.post.mockRejectedValue({ status: 403 });
    expect(await addToTrip({ tripId: "t", kind: "destinations", placeId: "d1" })).toEqual({ error: "Você não tem permissão para alterar o roteiro desta viagem." });
  });
});

describe("addToTrip com ponto turístico", () => {
  it("adiciona como atividade na parada do destino do ponto", async () => {
    routes({ "/trip-destinations": page([{ id: "s1", destinationId: "d1" }]), "/tourist-spots/p1": { destinationId: "d1" }, "/trip-activities": page([]) });
    expect(await addToTrip({ tripId: "t", kind: "tourist-spots", placeId: "p1" })).toEqual({ data: { status: "added", addedDestination: false } });
    expect(mocks.post).toHaveBeenCalledWith("/trip-activities", { tripDestinationId: "s1", touristSpotId: "p1", dateTime: null, durationMinutes: null, expectedCost: null, status: "PENDING" }, { token: "jwt" });
  });

  it("não duplica atividade existente", async () => {
    routes({ "/trip-destinations": page([{ id: "s1", destinationId: "d1" }]), "/tourist-spots/p1": { destinationId: "d1" }, "/trip-activities": page([{ id: "a1", touristSpotId: "p1" }]) });
    expect(await addToTrip({ tripId: "t", kind: "tourist-spots", placeId: "p1" })).toEqual({ data: { status: "already" } });
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("pede confirmação quando o destino do ponto não está no roteiro", async () => {
    routes({ "/trip-destinations": page([]), "/tourist-spots/p1": { destinationId: "d1" }, "/destinations/d1": { name: "Gramado" } });
    expect(await addToTrip({ tripId: "t", kind: "tourist-spots", placeId: "p1" })).toEqual({ data: { status: "needs-destination", destinationName: "Gramado" } });
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("adiciona destino e atividade quando confirmado", async () => {
    routes({ "/trip-destinations": page([]), "/tourist-spots/p1": { destinationId: "d1" } });
    mocks.post.mockResolvedValueOnce({ id: "s9" }).mockResolvedValueOnce({ id: "a9" });
    expect(await addToTrip({ tripId: "t", kind: "tourist-spots", placeId: "p1", includeDestination: true })).toEqual({ data: { status: "added", addedDestination: true } });
    expect(mocks.post).toHaveBeenNthCalledWith(1, "/trip-destinations", expect.objectContaining({ tripId: "t", destinationId: "d1" }), { token: "jwt" });
    expect(mocks.post).toHaveBeenNthCalledWith(2, "/trip-activities", expect.objectContaining({ tripDestinationId: "s9", touristSpotId: "p1" }), { token: "jwt" });
  });

  it("recusa ponto sem destino", async () => {
    routes({ "/trip-destinations": page([]), "/tourist-spots/p1": { destinationId: null } });
    expect(await addToTrip({ tripId: "t", kind: "tourist-spots", placeId: "p1" })).toHaveProperty("error");
    expect(mocks.post).not.toHaveBeenCalled();
  });
});
