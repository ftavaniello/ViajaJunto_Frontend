// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const { VisitedCountries } = await import("@/features/account/VisitedCountries");

describe("VisitedCountries", () => {
  it("lists each country with its flag and trip count", () => {
    render(
      <VisitedCountries
        result={{
          data: [
            { country: "Brasil", countryCode: "BR", tripCount: 2 },
            { country: "Atlântida", countryCode: null, tripCount: 1 },
          ],
        }}
      />,
    );

    const items = within(screen.getByRole("list", { name: "Países visitados" })).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain("Brasil");
    expect(items[0].textContent).toContain("2 viagens concluídas");
    expect(items[1].textContent).toContain("1 viagem concluída");
    // Both have a decorative image: the real flag and the globe fallback.
    for (const item of items) {
      expect(item.querySelector('svg[aria-hidden="true"], [aria-hidden="true"] svg')).toBeTruthy();
    }
    expect(screen.getByText("2 países visitados")).toBeTruthy();
  });

  it("explains how countries appear when there are none", () => {
    render(<VisitedCountries result={{ data: [] }} />);

    expect(screen.getByText("Nenhum país visitado ainda")).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("shows the error with a retry action", () => {
    render(<VisitedCountries result={{ error: "Não foi possível conectar ao servidor." }} />);

    expect(screen.getByRole("alert").textContent).toContain("Não foi possível conectar ao servidor.");
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeTruthy();
  });
});
