// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const { updateProfile } = vi.hoisted(() => ({ updateProfile: vi.fn() }));

vi.mock("@/features/account/actions", () => ({ updateProfile }));

const { ProfileForm } = await import("@/features/account/ProfileForm");

const initialValues = { name: "Ana Souza", email: "ana@example.com" };
const name = () => screen.getByLabelText("Nome *");
const email = () => screen.getByLabelText("E-mail *");
const save = () => userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

afterEach(() => {
  vi.clearAllMocks();
});

describe("ProfileForm", () => {
  it("starts with the account data", () => {
    render(<ProfileForm initialValues={initialValues} />);

    expect((name() as HTMLInputElement).value).toBe("Ana Souza");
    expect((email() as HTMLInputElement).value).toBe("ana@example.com");
    expect(email().getAttribute("autocomplete")).toBe("email");
  });

  it("focuses the first invalid field instead of saving", async () => {
    render(<ProfileForm initialValues={initialValues} />);

    await userEvent.clear(name());
    await save();

    expect(document.activeElement).toBe(name());
    expect(screen.getByText("Informe seu nome.")).toBeTruthy();
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it("saves and confirms", async () => {
    updateProfile.mockResolvedValue({ data: { ...initialValues, name: "Ana Lima" } });
    render(<ProfileForm initialValues={initialValues} />);

    await userEvent.clear(name());
    await userEvent.type(name(), "Ana Lima");
    await save();

    expect(updateProfile).toHaveBeenCalledWith({ name: "Ana Lima", email: "ana@example.com" });
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Dados atualizados."));
  });

  it("says when there is nothing to save", async () => {
    updateProfile.mockResolvedValue({ data: null });
    render(<ProfileForm initialValues={initialValues} />);

    await save();

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Nenhuma alteração para salvar."));
  });

  it("keeps the values and shows the error when saving fails", async () => {
    updateProfile.mockResolvedValue({ error: "Já existe uma conta com este e-mail." });
    render(<ProfileForm initialValues={initialValues} />);

    await userEvent.clear(email());
    await userEvent.type(email(), "bia@example.com");
    await save();

    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Já existe uma conta com este e-mail."));
    expect((email() as HTMLInputElement).value).toBe("bia@example.com");
  });
});
