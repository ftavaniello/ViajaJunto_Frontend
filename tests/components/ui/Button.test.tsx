// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/Button";

describe("Button", () => {
  it("does not submit forms by default", () => {
    render(<Button>Salvar</Button>);

    expect(screen.getByRole("button", { name: "Salvar" }).getAttribute("type")).toBe("button");
  });

  it("accepts type submit when that is the intention", () => {
    render(<Button type="submit">Enviar</Button>);

    expect(screen.getByRole("button").getAttribute("type")).toBe("submit");
  });

  it("calls onClick when clicked", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Salvar</Button>);

    await userEvent.click(screen.getByRole("button"));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("is disabled, busy and announces loading while loading", async () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Salvar</Button>);
    const button = screen.getByRole("button");

    expect(button.hasAttribute("disabled")).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.textContent).toContain("Carregando");

    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("does not mark idle buttons as busy", () => {
    render(<Button>Salvar</Button>);

    expect(screen.getByRole("button").hasAttribute("aria-busy")).toBe(false);
  });

  it("uses aria-label as the name of icon buttons", () => {
    render(
      <Button variant="icon" aria-label="Fechar">
        <span aria-hidden="true">×</span>
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Fechar" })).toBeTruthy();
  });

  it("keeps extra class names", () => {
    render(<Button className="extra">Salvar</Button>);

    expect(screen.getByRole("button").className).toContain("extra");
  });
});
