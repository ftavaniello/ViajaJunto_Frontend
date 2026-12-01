// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FormField } from "@/components/ui/FormField";

describe("FormField", () => {
  it("associates the label with the input", () => {
    render(<FormField label="Nome" name="nome" />);

    const input = screen.getByLabelText("Nome");
    expect(input.getAttribute("name")).toBe("nome");
    expect(input.getAttribute("type")).toBe("text");
  });

  it("marks required fields visually and on the input", () => {
    render(<FormField label="E-mail" type="email" required />);

    const input = screen.getByRole("textbox");
    expect(input.hasAttribute("required")).toBe(true);
    expect(document.querySelector("label")?.textContent).toBe("E-mail *");
  });

  it("links help and error texts through aria-describedby", () => {
    render(<FormField label="Senha" type="password" helpText="Use 8 caracteres." error="Senha curta." />);

    const input = screen.getByLabelText("Senha");
    const ids = input.getAttribute("aria-describedby")!.split(" ");
    const texts = ids.map((id) => document.getElementById(id)?.textContent);

    expect(texts).toEqual(["Use 8 caracteres.", "Senha curta."]);
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("keeps descriptions provided by the consumer", () => {
    render(
      <>
        <p id="externo">Dica</p>
        <FormField label="Nome" aria-describedby="externo" helpText="Ajuda" />
      </>,
    );

    expect(screen.getByLabelText("Nome").getAttribute("aria-describedby")).toMatch(/^externo /);
  });

  it("is not invalid without an error", () => {
    render(<FormField label="Nome" />);

    expect(screen.getByLabelText("Nome").hasAttribute("aria-invalid")).toBe(false);
    expect(screen.getByLabelText("Nome").hasAttribute("aria-describedby")).toBe(false);
  });

  it("shows and hides the password without submitting the form", async () => {
    let submitted = false;
    render(
      <form onSubmit={(event) => { event.preventDefault(); submitted = true; }}>
        <FormField label="Senha" type="password" />
      </form>,
    );
    const input = screen.getByLabelText("Senha");

    expect(input.getAttribute("type")).toBe("password");

    await userEvent.click(screen.getByRole("button", { name: "Mostrar Senha" }));
    expect(input.getAttribute("type")).toBe("text");

    await userEvent.click(screen.getByRole("button", { name: "Ocultar Senha" }));
    expect(input.getAttribute("type")).toBe("password");
    expect(submitted).toBe(false);
  });

  it("disables the password toggle with the field", () => {
    render(<FormField label="Senha" type="password" disabled />);

    expect(screen.getByRole("button", { name: "Mostrar Senha" }).hasAttribute("disabled")).toBe(true);
  });

  it("renders the visibility toggle only for passwords", () => {
    render(<FormField label="Data" type="date" />);

    expect(screen.queryByRole("button")).toBeNull();
  });
});
