// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({ getOwnReview: vi.fn(), saveReview: vi.fn(), deleteReview: vi.fn() }));
vi.mock("@/features/explore/review-actions", () => mocks);
import { ReviewActions } from "@/features/explore/ReviewActions";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getOwnReview.mockResolvedValue({ data: { signedIn: true, review: null } });
  mocks.saveReview.mockResolvedValue({ data: true });
  mocks.deleteReview.mockResolvedValue({ data: true });
});

describe("avaliações", () => {
  it("convida visitantes a entrar", async () => {
    mocks.getOwnReview.mockResolvedValue({ data: { signedIn: false, review: null } });
    render(<ReviewActions kind="destinations" placeId="d" onChanged={vi.fn()} />);
    expect(await screen.findByRole("link", { name: "Entre na sua conta" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Avaliar este lugar/ })).toBeNull();
  });
  it("publica avaliação e atualiza os detalhes", async () => {
    const user = userEvent.setup(); const onChanged = vi.fn();
    render(<ReviewActions kind="destinations" placeId="d" onChanged={onChanged} />);
    await user.click(await screen.findByRole("button", { name: /Avaliar este lugar/ }));
    const dialog = screen.getByRole("dialog", { name: "Avaliar este lugar" });
    await user.click(within(dialog).getByRole("radio", { name: "5 estrelas" }));
    await user.type(within(dialog).getByRole("textbox", { name: "Comentário (opcional)" }), "Gostei");
    await user.click(within(dialog).getByRole("button", { name: "Salvar avaliação" }));
    await waitFor(() => expect(mocks.saveReview).toHaveBeenCalledWith("destinations", "d", 5, "Gostei", undefined));
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
  });
  it("edita a própria avaliação e atualiza os detalhes", async () => {
    mocks.getOwnReview.mockResolvedValue({ data: { signedIn: true, review: { id: "r", userId: "ana", rating: 4, comment: "Bom" } } });
    const user = userEvent.setup(); const onChanged = vi.fn();
    render(<ReviewActions kind="destinations" placeId="d" onChanged={onChanged} />);
    await user.click(await screen.findByRole("button", { name: "Editar" }));
    const dialog = screen.getByRole("dialog", { name: "Editar avaliação" });
    await user.click(within(dialog).getByRole("radio", { name: "5 estrelas" }));
    const comment = within(dialog).getByRole("textbox", { name: "Comentário (opcional)" });
    await user.clear(comment); await user.type(comment, "Adorei");
    await user.click(within(dialog).getByRole("button", { name: "Salvar avaliação" }));
    await waitFor(() => expect(mocks.saveReview).toHaveBeenCalledWith("destinations", "d", 5, "Adorei", "r"));
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
  });
  it("confirma exclusão da própria avaliação", async () => {
    mocks.getOwnReview.mockResolvedValue({ data: { signedIn: true, review: { id: "r", userId: "ana", rating: 4, comment: "Bom" } } });
    const user = userEvent.setup(); const onChanged = vi.fn();
    render(<ReviewActions kind="tourist-spots" placeId="p" onChanged={onChanged} />);
    await user.click(await screen.findByRole("button", { name: "Excluir" }));
    const dialog = screen.getByRole("dialog", { name: "Excluir avaliação" });
    expect(mocks.deleteReview).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "Excluir avaliação" }));
    await waitFor(() => expect(mocks.deleteReview).toHaveBeenCalledWith("tourist-spots", "r"));
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
  });
});
