// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const { deleteAccount, replace } = vi.hoisted(() => ({ deleteAccount: vi.fn(), replace: vi.fn() }));

vi.mock("@/features/account/actions", () => ({ deleteAccount }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const { DeleteAccount } = await import("@/features/account/DeleteAccount");

async function openAndConfirm() {
  await userEvent.click(screen.getByRole("button", { name: "Excluir minha conta" }));
  const dialog = screen.getByRole("dialog", { name: "Excluir sua conta?" });
  await userEvent.click(within(dialog).getByRole("button", { name: "Excluir conta" }));
  return dialog;
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("DeleteAccount", () => {
  it("asks for confirmation before deleting", async () => {
    render(<DeleteAccount />);

    await userEvent.click(screen.getByRole("button", { name: "Excluir minha conta" }));

    expect(screen.getByRole("dialog", { name: "Excluir sua conta?" })).toBeTruthy();
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it("goes to the home page after deleting", async () => {
    deleteAccount.mockResolvedValue({ data: true });
    render(<DeleteAccount />);

    await openAndConfirm();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  });

  it("stays on the page and explains a refusal", async () => {
    deleteAccount.mockResolvedValue({ error: "Você ainda é dono de viagens." });
    render(<DeleteAccount />);

    const dialog = await openAndConfirm();

    await waitFor(() => expect(within(dialog).getByRole("alert").textContent).toBe("Você ainda é dono de viagens."));
    expect(replace).not.toHaveBeenCalled();
  });
});
