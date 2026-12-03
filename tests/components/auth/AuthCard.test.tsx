// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AuthCard } from "@/components/auth/AuthCard";

describe("AuthCard", () => {
  it("renders the title as the page heading, labelling the section", () => {
    render(
      <AuthCard title="Entrar" description="Acesse suas viagens." footer={<a href="/criar-conta">Criar conta</a>}>
        <form aria-label="Formulário" />
      </AuthCard>,
    );

    const heading = screen.getByRole("heading", { level: 1, name: "Entrar" });
    expect(screen.getByRole("region", { name: "Entrar" }).contains(heading)).toBe(true);
    expect(screen.getByText("Acesse suas viagens.")).toBeTruthy();
    expect(screen.getByRole("form", { name: "Formulário" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Criar conta" })).toBeTruthy();
  });
});
