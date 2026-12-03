// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/lib/auth/actions", () => ({ logout: vi.fn() }));
vi.mock("@/features/notifications/actions", () => ({
  getUnreadCount: vi.fn().mockResolvedValue({ data: 0 }),
  listNotifications: vi.fn(),
  markAsRead: vi.fn(),
  markAllAsRead: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ getSession }));

const { SessionHeader, SessionHeaderFallback } = await import("@/components/layout/SessionHeader");

afterEach(() => {
  vi.clearAllMocks();
});

describe("SessionHeader", () => {
  it("shows the visitor header without a session", async () => {
    getSession.mockResolvedValue(null);

    render(await SessionHeader());

    expect(screen.getByRole("link", { name: "Entrar" })).toBeTruthy();
  });

  it("shows the signed-in header for the session user", async () => {
    getSession.mockResolvedValue({ id: "1", name: "Ana Souza", email: "ana@example.com" });

    render(await SessionHeader());

    expect(screen.getByRole("button", { name: "Sair" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Entrar" })).toBeNull();
  });
});

describe("SessionHeaderFallback", () => {
  it("shows only the brand while the session loads", () => {
    render(<SessionHeaderFallback />);

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "ViajaJunto" }).getAttribute("href")).toBe("/");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
