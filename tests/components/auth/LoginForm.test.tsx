// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const { login } = vi.hoisted(() => ({ login: vi.fn() }));

vi.mock("@/lib/auth/actions", () => ({ login }));

const { LoginForm } = await import("@/components/auth/LoginForm");

const email = () => screen.getByLabelText("E-mail *");
const password = () => screen.getByLabelText("Senha *");
const submit = () => userEvent.click(screen.getByRole("button", { name: "Entrar" }));
const errorOf = (input: HTMLElement) =>
  input.getAttribute("aria-describedby")?.split(" ").map((id) => document.getElementById(id)?.textContent).join(" ");

afterEach(() => {
  vi.clearAllMocks();
});

describe("LoginForm", () => {
  it("has email and password fields with the right autocomplete", () => {
    render(<LoginForm />);

    expect(email().getAttribute("type")).toBe("email");
    expect(email().getAttribute("autocomplete")).toBe("email");
    expect(password().getAttribute("type")).toBe("password");
    expect(password().getAttribute("autocomplete")).toBe("current-password");
    expect(screen.getByRole("button", { name: "Mostrar Senha" })).toBeTruthy();
  });

  it("shows errors and focuses the first invalid field instead of submitting", async () => {
    render(<LoginForm />);

    await submit();

    expect(errorOf(email())).toBe("Informe seu e-mail.");
    expect(errorOf(password())).toBe("Informe sua senha.");
    expect(document.activeElement).toBe(email());
    expect(login).not.toHaveBeenCalled();
  });

  it("updates errors as the person types after the first submit", async () => {
    render(<LoginForm />);
    await submit();

    await userEvent.type(email(), "ana@example.com");

    expect(email().hasAttribute("aria-invalid")).toBe(false);
    expect(errorOf(password())).toBe("Informe sua senha.");
  });

  it("sends the form data to the login action", async () => {
    login.mockResolvedValue({});
    render(<LoginForm />);

    await userEvent.type(email(), "ana@example.com");
    await userEvent.type(password(), "segredo");
    await submit();

    await waitFor(() => expect(login).toHaveBeenCalledOnce());
    const formData = login.mock.calls[0][1] as FormData;
    expect(formData.get("email")).toBe("ana@example.com");
    expect(formData.get("password")).toBe("segredo");
  });

  it("shows the action's error in an alert and keeps the values", async () => {
    login.mockResolvedValue({ error: "E-mail ou senha incorretos." });
    render(<LoginForm />);

    await userEvent.type(email(), "ana@example.com");
    await userEvent.type(password(), "errada");
    await submit();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Não foi possível entrar");
    expect(alert.textContent).toContain("E-mail ou senha incorretos.");
    expect((email() as HTMLInputElement).value).toBe("ana@example.com");
    expect((password() as HTMLInputElement).value).toBe("errada");
  });

  it("shows the button as loading while the action runs", async () => {
    let finish: (state: object) => void = () => {};
    login.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<LoginForm />);

    await userEvent.type(email(), "ana@example.com");
    await userEvent.type(password(), "segredo");
    await submit();

    const button = screen.getByRole("button", { name: /Entrar/ });
    await waitFor(() => expect(button.getAttribute("aria-busy")).toBe("true"));

    finish({});
    await waitFor(() => expect(button.hasAttribute("aria-busy")).toBe(false));
  });
});
