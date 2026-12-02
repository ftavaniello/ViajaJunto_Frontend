// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LocationMap from "@/features/explore/LocationMap";

describe("LocationMap", () => {
  it("renders an OpenStreetMap map with attribution and a marker", () => {
    const { container } = render(<LocationMap latitude={-30.027222} longitude={-51.228056} name="Mercado Público" zoom={16} />);

    expect(container.querySelector(".leaflet-container")).toBeTruthy();
    expect(container.querySelector(".leaflet-interactive")).toBeTruthy();
    expect(screen.getByRole("link", { name: "OpenStreetMap" }).getAttribute("href")).toBe(
      "https://www.openstreetmap.org/copyright",
    );
  });

  it("describes the map for screen readers", () => {
    render(<LocationMap latitude={-29.378} longitude={-50.876} name="Gramado" zoom={12} />);

    expect(screen.getByRole("figure").textContent).toContain("Mapa com a localização de Gramado.");
  });

  it("offers zoom buttons named in Portuguese", () => {
    render(<LocationMap latitude={-29.378} longitude={-50.876} name="Gramado" zoom={12} />);

    expect(screen.getByRole("button", { name: "Aproximar" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Afastar" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Zoom in" })).toBeNull();
  });
});
