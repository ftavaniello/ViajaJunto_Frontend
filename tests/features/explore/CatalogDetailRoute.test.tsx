// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/explore/CatalogDetail", () => ({
  CatalogDetail: ({ id, kind }: { id: string; kind: string }) => <p>{`detalhe ${kind} ${id}`}</p>,
}));

const { CatalogDetailFallback, CatalogDetailRoute } = await import("@/features/explore/CatalogDetailRoute");

describe("CatalogDetailRoute", () => {
  it("reads the id from the route params and renders the details screen", async () => {
    render(await CatalogDetailRoute({ params: Promise.resolve({ id: "d1" }), kind: "destinations" }));

    expect(screen.getByText("detalhe destinations d1")).toBeTruthy();
  });

  it("keeps the kind given by the page", async () => {
    render(await CatalogDetailRoute({ params: Promise.resolve({ id: "p1" }), kind: "tourist-spots" }));

    expect(screen.getByText("detalhe tourist-spots p1")).toBeTruthy();
  });
});

describe("CatalogDetailFallback", () => {
  it("shows the same loading message as the details screen", () => {
    render(<CatalogDetailFallback />);

    expect(screen.getByRole("status").textContent).toBe("Carregando lugar...");
  });
});
