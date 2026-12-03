// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState, ErrorState, LoadingState, PageLoadingState } from "@/components/ui/Feedback";

describe("LoadingState", () => {
  it("announces a default message in a status region", () => {
    render(<LoadingState />);

    expect(screen.getByRole("status").textContent).toBe("Carregando...");
  });

  it("uses the given message", () => {
    render(<LoadingState message="Carregando viagens..." />);

    expect(screen.getByRole("status").textContent).toBe("Carregando viagens...");
  });
});

describe("PageLoadingState", () => {
  it("announces a default message in a status region", () => {
    render(<PageLoadingState />);

    expect(screen.getByRole("status").textContent).toBe("Carregando...");
  });

  it("uses the given message and hides the indicator from screen readers", () => {
    render(<PageLoadingState message="Carregando suas viagens..." />);

    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Carregando suas viagens...");
    expect(status.querySelector('[aria-hidden="true"]')).toBeTruthy();
  });
});

describe("ErrorState", () => {
  it("shows title and description in an alert", () => {
    render(<ErrorState title="Falhou" description="Tente novamente." />);

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Falhou");
    expect(alert.textContent).toContain("Tente novamente.");
  });

  it("keeps the action outside the alert", () => {
    render(<ErrorState title="Falhou" action={<button>Tentar novamente</button>} />);

    const action = screen.getByRole("button", { name: "Tentar novamente" });
    expect(screen.getByRole("alert").contains(action)).toBe(false);
  });
});

describe("EmptyState", () => {
  it("shows title, description and action without an alert", () => {
    render(<EmptyState title="Nada aqui" description="Seus itens aparecerão aqui." action={<button>Criar</button>} />);

    expect(screen.getByText("Nada aqui")).toBeTruthy();
    expect(screen.getByText("Seus itens aparecerão aqui.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Criar" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("omits the description when not given", () => {
    const { container } = render(<EmptyState title="Nada aqui" />);

    expect(container.querySelectorAll("p")).toHaveLength(1);
  });
});
