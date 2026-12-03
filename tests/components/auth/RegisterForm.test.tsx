// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const { register } = vi.hoisted(() => ({ register: vi.fn() }));

vi.mock("@/lib/auth/actions", () => ({ register }));

const { RegisterForm } = await import("@/components/auth/RegisterForm");

const name = () => screen.getByLabelText("Nome *");
const email = () => screen.getByLabelText("E-mail *");
const password = () => screen.getByLabelText("Senha *");
const submit = () => userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
const descriptionOf = (input: HTMLElement) =>
  input.getAttribute("aria-describedby")?.split(" ").map((id) => document.getElementById(id)?.textContent).join(" ");

afterEach(() => {
  vi.clearAllMocks();
});

describe("RegisterForm", () => {
  it("has name, email and password fields with the right autocomplete and help", () => {
    render(<RegisterForm />);

    expect(name().getAttribute("autocomplete")).toBe("name");
    expect(email().getAttribute("autocomplete")).toBe("email");
    expect(password().getAttribute("autocomplete")).toBe("new-password");
    expect(descriptionOf(password())).toBe("Use de 8 a 72 caracteres.");
  });

  it("shows every error and focuses the name when all is empty", async () => {
    render(<RegisterForm />);

    await submit();

    expect(descriptionOf(name())).toBe("Informe seu nome.");
    expect(descriptionOf(email())).toBe("Informe seu e-mail.");
    expect(descriptionOf(password())).toBe("Use de 8 a 72 caracteres. Informe uma senha.");
    expect(document.activeElement).toBe(name());
    expect(register).not.toHaveBeenCalled();
  });

  it("focuses the first invalid field when earlier fields are valid", async () => {
    render(<RegisterForm />);

    await userEvent.type(name(), "Ana Souza");
    await userEvent.type(email(), "ana@example.com");
    await userEvent.type(password(), "curta");
    await submit();

    expect(descriptionOf(password())).toContain("A senha deve ter pelo menos 8 caracteres.");
    expect(document.activeElement).toBe(password());
    expect(register).not.toHaveBeenCalled();
  });

  it("sends the form data to the register action", async () => {
    register.mockResolvedValue({});
    render(<RegisterForm />);

    await userEvent.type(name(), "Ana Souza");
    await userEvent.type(email(), "ana@example.com");
    await userEvent.type(password(), "viaja-junto-2026");
    await submit();

    await waitFor(() => expect(register).toHaveBeenCalledOnce());
    const formData = register.mock.calls[0][1] as FormData;
    expect(Object.fromEntries(formData)).toEqual({
      name: "Ana Souza",
      email: "ana@example.com",
      password: "viaja-junto-2026",
    });
  });

  it("shows the action's error in an alert and keeps the values", async () => {
    register.mockResolvedValue({ error: "Já existe uma conta com este e-mail." });
    render(<RegisterForm />);

    await userEvent.type(name(), "Ana Souza");
    await userEvent.type(email(), "ana@example.com");
    await userEvent.type(password(), "viaja-junto-2026");
    await submit();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Não foi possível criar a conta");
    expect(alert.textContent).toContain("Já existe uma conta com este e-mail.");
    expect((name() as HTMLInputElement).value).toBe("Ana Souza");
  });
});
