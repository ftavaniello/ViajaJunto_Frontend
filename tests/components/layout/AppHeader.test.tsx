// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { navigation, logout } = vi.hoisted(() => ({ navigation: { pathname: "/" }, logout: vi.fn() }));

vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));
vi.mock("@/lib/auth/actions", () => ({ logout }));
vi.mock("@/features/notifications/actions", () => ({
  getUnreadCount: vi.fn().mockResolvedValue({ data: 0 }),
  listNotifications: vi.fn().mockResolvedValue({ data: { data: [], meta: { hasNext: false } } }),
  markAsRead: vi.fn(),
  markAllAsRead: vi.fn(),
}));

const { AppHeader } = await import("@/components/layout/AppHeader");

const user = { id: "1", name: "Ana Souza", email: "ana@example.com" };

beforeEach(() => {
  navigation.pathname = "/";
});

describe("AppHeader", () => {
  it("shows Explorar, Entrar and Criar conta to visitors", () => {
    render(<AppHeader user={null} />);

    expect(screen.getByRole("link", { name: "ViajaJunto" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: "Explorar" }).getAttribute("href")).toBe("/explorar");
    expect(screen.getByRole("link", { name: "Entrar" }).getAttribute("href")).toBe("/entrar");
    expect(screen.getByRole("link", { name: "Criar conta" }).getAttribute("href")).toBe("/criar-conta");
    expect(screen.queryByRole("button", { name: "Sair" })).toBeNull();
  });

  it("shows the signed-in options with the user's initials and a logout button", () => {
    render(<AppHeader user={user} />);

    const account = within(screen.getByRole("list", { name: "Sua conta" }));
    expect(screen.getByRole("link", { name: "Minhas viagens" }).getAttribute("href")).toBe("/minhas-viagens");
    // Notificações opens a panel in the header instead of navigating.
    expect(account.getByRole("button", { name: "Notificações" }).getAttribute("aria-expanded")).toBe("false");
    expect(account.queryByRole("link", { name: "Notificações" })).toBeNull();
    expect(account.getByRole("link", { name: "Conta" }).textContent).toContain("AS");
    expect(account.getByRole("button", { name: "Sair" }).getAttribute("type")).toBe("submit");
    expect(screen.queryByRole("link", { name: "Entrar" })).toBeNull();
  });

  it("marks the current page, including nested routes", () => {
    navigation.pathname = "/explorar/destinos/1";
    render(<AppHeader user={null} />);

    expect(screen.getByRole("link", { name: "Explorar" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Entrar" }).hasAttribute("aria-current")).toBe(false);
  });

  it("marks the access action of the current page", () => {
    navigation.pathname = "/entrar";
    render(<AppHeader user={null} />);

    expect(screen.getByRole("link", { name: "Entrar" }).getAttribute("aria-current")).toBe("page");
  });

  it("opens and closes the mobile menu with the toggle", async () => {
    render(<AppHeader user={null} />);
    const toggle = screen.getByRole("button", { name: "Menu" });
    const menu = document.getElementById(toggle.getAttribute("aria-controls")!)!;

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(menu.dataset.open).toBe("false");

    await userEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.textContent).toBe("Fechar");
    expect(menu.dataset.open).toBe("true");

    await userEvent.click(toggle);
    expect(menu.dataset.open).toBe("false");
  });

  it("closes the menu with Esc and returns focus to the toggle", async () => {
    render(<AppHeader user={null} />);
    const toggle = screen.getByRole("button", { name: "Menu" });
    await userEvent.click(toggle);
    screen.getByRole("link", { name: "Explorar" }).focus();

    await userEvent.keyboard("{Escape}");

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
  });

  it("keeps the mobile menu open when Esc closes the notifications panel inside it", async () => {
    render(<AppHeader user={user} />);
    const toggle = screen.getByRole("button", { name: "Menu" });
    await userEvent.click(toggle);
    const bell = screen.getByRole("button", { name: "Notificações" });
    await userEvent.click(bell);

    await userEvent.keyboard("{Escape}");

    expect(bell.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(bell);
  });

  it("closes the menu after navigating to another page", async () => {
    const { rerender } = render(<AppHeader user={null} />);
    const toggle = screen.getByRole("button", { name: "Menu" });
    await userEvent.click(toggle);

    navigation.pathname = "/explorar";
    rerender(<AppHeader user={null} />);

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });
});
