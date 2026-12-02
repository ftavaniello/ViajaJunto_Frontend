// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { getSession, redirect } = vi.hoisted(() => ({
  getSession: vi.fn(),
  // Like Next.js, redirect() interrupts rendering by throwing.
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect ${path}`);
  }),
}));

vi.mock("@/lib/auth/session", () => ({ getSession }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/features/favorites/FavoritesPage", () => ({ FavoritesPage: () => <p>tela favoritos</p> }));

const { FavoritesRoute } = await import("@/features/favorites/FavoritesRoute");

afterEach(() => {
  vi.clearAllMocks();
});

describe("FavoritesRoute", () => {
  it("shows the favorites to signed-in users", async () => {
    getSession.mockResolvedValue({ id: "u1", name: "Ana", email: "ana@example.com" });

    render(await FavoritesRoute());

    expect(screen.getByText("tela favoritos")).toBeTruthy();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("sends visitors and expired sessions to the login", async () => {
    getSession.mockResolvedValue(null);

    await expect(FavoritesRoute()).rejects.toThrow("redirect /entrar");
    expect(redirect).toHaveBeenCalledWith("/entrar");
  });
});
