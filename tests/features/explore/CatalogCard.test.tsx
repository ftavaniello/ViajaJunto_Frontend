// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CatalogCard } from "@/features/explore/CatalogCard";
import { catalogItem } from "../../fixtures/explore";

describe("CatalogCard", () => {
  it("links destinations to their page and shows the country", () => {
    render(<CatalogCard item={catalogItem({ id: "d1", city: "Gramado" })} kind="destinations" />);

    expect(screen.getByRole("link", { name: "Gramado" }).getAttribute("href")).toBe("/explorar/destinos/d1");
    expect(screen.getByText("Brasil")).toBeTruthy();
  });

  it("links tourist spots to their page and shows city and country", () => {
    render(<CatalogCard item={catalogItem({ id: "p1", name: "Lago Negro", city: "Gramado" })} kind="tourist-spots" />);

    expect(screen.getByRole("link", { name: "Lago Negro" }).getAttribute("href")).toBe("/explorar/pontos/p1");
    expect(screen.getByText("Gramado, Brasil")).toBeTruthy();
  });

  it("shows only the country for tourist spots without a city", () => {
    render(<CatalogCard item={catalogItem({ name: "Lago Negro" })} kind="tourist-spots" />);

    expect(screen.getByText("Brasil")).toBeTruthy();
  });

  it("shows the photo only for http(s) URLs", () => {
    const { container, rerender } = render(
      <CatalogCard item={catalogItem({ photoUrl: "https://example.com/foto.jpg" })} kind="destinations" />,
    );
    expect(container.querySelector("img")?.getAttribute("src")).toBe("https://example.com/foto.jpg");

    rerender(<CatalogCard item={catalogItem({ photoUrl: "javascript:alert(1)" })} kind="destinations" />);
    expect(container.querySelector("img")).toBeNull();
  });

  it("translates the category and shows the description", () => {
    render(<CatalogCard item={catalogItem({ category: "BEACH", description: "Praias e trilhas." })} kind="destinations" />);

    expect(screen.getByText("Praia")).toBeTruthy();
    expect(screen.getByText("Praias e trilhas.")).toBeTruthy();
  });

  it("describes the rating for screen readers, in singular and plural", () => {
    const { rerender } = render(
      <CatalogCard item={catalogItem({ averageRating: 4.5, reviewCount: 2 })} kind="destinations" />,
    );
    expect(screen.getByLabelText("Nota 4,5 de 5; 2 avaliações")).toBeTruthy();

    rerender(<CatalogCard item={catalogItem({ averageRating: 5, reviewCount: 1 })} kind="destinations" />);
    expect(screen.getByLabelText("Nota 5 de 5; 1 avaliação")).toBeTruthy();
  });

  it("hides the rating without reviews and the footer when there is nothing to show", () => {
    const { container } = render(
      <CatalogCard item={catalogItem({ averageRating: 0, reviewCount: 0, category: "UNKNOWN" })} kind="destinations" />,
    );

    expect(container.textContent).not.toContain("★");
    expect(container.querySelector("footer")).toBeNull();
  });
});
