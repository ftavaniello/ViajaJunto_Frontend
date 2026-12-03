import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn(), token: vi.fn(), session: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: mocks, isApiError: (error: unknown) => typeof error === "object" && error !== null && "status" in error }));
vi.mock("@/lib/auth/session", () => ({ getSessionToken: mocks.token, getSession: mocks.session }));
import { deleteReview, getOwnReview, saveReview } from "@/features/explore/review-actions";

beforeEach(() => { vi.resetAllMocks(); mocks.token.mockResolvedValue("jwt"); mocks.session.mockResolvedValue({ id: "ana" }); });
describe("ações de avaliações", () => {
  it("cria avaliação de destino no endpoint correto", async () => {
    expect(await saveReview("destinations", "destino", 5, " Ótimo ")).toEqual({ data: true });
    expect(mocks.post).toHaveBeenCalledWith("/destination-reviews", { destinationId: "destino", rating: 5, comment: "Ótimo" }, { token: "jwt" });
  });
  it("edita avaliação de ponto turístico", async () => {
    expect(await saveReview("tourist-spots", "ponto", 4, "", "review/1")).toEqual({ data: true });
    expect(mocks.patch).toHaveBeenCalledWith("/reviews/review%2F1", { rating: 4, comment: "" }, { token: "jwt" });
  });
  it.each([0, 6, 3.5])("recusa nota inválida %s", async (rating) => {
    expect(await saveReview("destinations", "d", rating, "")).toHaveProperty("error");
    expect(mocks.post).not.toHaveBeenCalled();
  });
  it("explica a regra de viagem concluída", async () => {
    mocks.post.mockRejectedValue({ status: 403 });
    expect((await saveReview("destinations", "d", 5, "")).error).toContain("viagem concluída");
  });
  it("busca a própria avaliação mesmo em outra página", async () => {
    mocks.get.mockResolvedValueOnce({ data: [{ id: "other", userId: "bia" }], meta: { hasNext: true } }).mockResolvedValueOnce({ data: [{ id: "mine", userId: "ana", rating: 5, comment: null }], meta: { hasNext: false } });
    expect((await getOwnReview("destinations", "d")).data?.review?.id).toBe("mine");
    expect(mocks.get).toHaveBeenCalledTimes(2);
  });
  it("não consulta avaliações próprias quando é visitante", async () => {
    mocks.token.mockResolvedValue(undefined);
    expect(await getOwnReview("tourist-spots", "p")).toEqual({ data: { signedIn: false, review: null } });
    expect(mocks.get).not.toHaveBeenCalled();
  });
  it("exclui a avaliação pelo endpoint correto", async () => {
    expect(await deleteReview("tourist-spots", "r")).toEqual({ data: true });
    expect(mocks.delete).toHaveBeenCalledWith("/reviews/r", { token: "jwt" });
  });
});
