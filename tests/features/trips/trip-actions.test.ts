import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn(), put: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: mocks, isApiError: (error: unknown) => typeof error === "object" && error !== null && "status" in error }));
vi.mock("@/lib/auth/session", () => ({ getSessionToken: mocks.token }));
import { createTrip, joinTrip, listTrips, updateTripColor } from "@/features/trips/actions";
import { changePermission, removeParticipant } from "@/features/trips/participant-actions";
import { saveBudget } from "@/features/trips/budget-actions";
import { reorderStops, saveActivity, saveStop } from "@/features/trips/itinerary-actions";

beforeEach(() => { vi.resetAllMocks(); mocks.token.mockResolvedValue("jwt"); });

describe("ações de viagens", () => {
  it("envia o filtro de status à API", async () => {
    mocks.get.mockResolvedValue({ data: [] });
    await listTrips("COMPLETED", 2);
    expect(mocks.get).toHaveBeenCalledWith("/trips?page=2&limit=9&status=COMPLETED", { token: "jwt" });
  });
  it("cria viagem sem enviar campos opcionais vazios", async () => {
    mocks.post.mockResolvedValue({ id: "t" });
    await createTrip({ name: " Serra ", description: "", startDate: "", endDate: "" });
    expect(mocks.post).toHaveBeenCalledWith("/trips", { name: "Serra" }, { token: "jwt" });
  });
  it("envia a cor escolhida ao criar a viagem", async () => {
    mocks.post.mockResolvedValue({ id: "t" });
    await createTrip({ name: "Serra", description: "", startDate: "", endDate: "", color: "GREEN" });
    expect(mocks.post).toHaveBeenCalledWith("/trips", { name: "Serra", color: "GREEN" }, { token: "jwt" });
  });
  it("altera e remove a cor da viagem", async () => {
    mocks.patch.mockResolvedValue({ id: "t" });
    await updateTripColor("t", "PURPLE");
    expect(mocks.patch).toHaveBeenCalledWith("/trips/t", { color: "PURPLE" }, { token: "jwt" });
    await updateTripColor("t", null);
    expect(mocks.patch).toHaveBeenLastCalledWith("/trips/t", { color: null }, { token: "jwt" });
  });
  it("rejeita cor inválida e explica quando só o criador pode alterar", async () => {
    expect(await updateTripColor("t", "BLACK" as never)).toEqual({ error: "Selecione uma cor válida." });
    expect(mocks.patch).not.toHaveBeenCalled();
    mocks.patch.mockRejectedValue({ status: 403 });
    expect(await updateTripColor("t", "RED")).toEqual({ error: "Somente quem criou a viagem pode alterar a cor." });
  });
  it("rejeita data final anterior à inicial", async () => {
    expect(await createTrip({ name: "Serra", description: "", startDate: "2026-12-05", endDate: "2026-12-01" })).toHaveProperty("error");
    expect(mocks.post).not.toHaveBeenCalled();
  });
  it("normaliza código de convite", async () => {
    mocks.post.mockResolvedValue({ id: "t" });
    await joinTrip(" abcd2345 ");
    expect(mocks.post).toHaveBeenCalledWith("/trips/join", { code: "ABCD2345" }, { token: "jwt" });
  });
  it("rejeita código inválido sem chamada à API", async () => {
    expect(await joinTrip("inválido")).toHaveProperty("error");
    expect(mocks.post).not.toHaveBeenCalled();
  });
  it("informa quando falta permissão para remover participante", async () => {
    mocks.delete.mockRejectedValue({ status: 403 });
    expect(await removeParticipant("m")).toEqual({ error: "Você não tem permissão para realizar esta ação." });
  });
  it("envia alteração de permissão ao participante", async () => {
    await changePermission("m/1", "EDITOR");
    expect(mocks.patch).toHaveBeenCalledWith("/trip-members/m%2F1", { permission: "EDITOR" }, { token: "jwt" });
  });
});

describe("orçamento e roteiro", () => {
  it("cria orçamento com valor decimal", async () => {
    expect(await saveBudget("t", "1500,50", false)).toEqual({ data: true });
    expect(mocks.post).toHaveBeenCalledWith("/budgets", { tripId: "t", totalValue: 1500.5 }, { token: "jwt" });
  });
  it("localiza orçamento paginado antes de atualizá-lo", async () => {
    mocks.get.mockResolvedValueOnce({ data: [], meta: { hasNext: true } }).mockResolvedValueOnce({ data: [{ id: "b", tripId: "t" }], meta: { hasNext: false } });
    expect(await saveBudget("t", "500", true)).toEqual({ data: true });
    expect(mocks.patch).toHaveBeenCalledWith("/budgets/b", { totalValue: 500 }, { token: "jwt" });
  });
  it.each(["-1", "1,234", "abc"])("rejeita orçamento inválido %s", async (amount) => {
    expect(await saveBudget("t", amount, false)).toHaveProperty("error");
    expect(mocks.post).not.toHaveBeenCalled();
  });
  it("não adiciona destino com saída anterior à chegada", async () => {
    expect(await saveStop({ tripId: "t", destinationId: "d", arrival: "2026-11-10", departure: "2026-11-01", description: "" })).toHaveProperty("error");
    expect(mocks.post).not.toHaveBeenCalled();
  });
  it("reordena destinos com os identificadores informados", async () => {
    await reorderStops("t", ["b", "a"]);
    expect(mocks.put).toHaveBeenCalledWith("/trips/t/destinations/order", { destinationIds: ["b", "a"] }, { token: "jwt" });
  });
  it("rejeita duração de atividade inválida", async () => {
    expect(await saveActivity({ stopId: "s", touristSpotId: "p", dateTime: "", duration: "0", cost: "", status: "PENDING" })).toHaveProperty("error");
    expect(mocks.post).not.toHaveBeenCalled();
  });
});
