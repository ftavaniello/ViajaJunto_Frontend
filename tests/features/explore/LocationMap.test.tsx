// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { Activity } from "react";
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

  it("builds the map again when a hidden page is shown again", () => {
    // Next.js keeps visited pages inside <Activity> and shows them again on return.
    const map = <LocationMap latitude={-30.03} longitude={-51.23} name="Porto Alegre" zoom={12} />;
    const { container, rerender } = render(<Activity mode="visible">{map}</Activity>);

    act(() => rerender(<Activity mode="hidden">{map}</Activity>));
    act(() => rerender(<Activity mode="visible">{map}</Activity>));

    expect(container.querySelectorAll(".leaflet-container")).toHaveLength(1);
    expect(container.querySelector(".leaflet-tile-pane")).toBeTruthy();
    expect(container.querySelector(".leaflet-interactive")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Aproximar" })).toBeTruthy();
  });
});
