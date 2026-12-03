import { describe, expect, it } from "vitest";
import { getInitials, getNavigation, isActivePath, ROUTES } from "@/components/layout/navigation";

const user = { id: "1", name: "Ana Souza Lima", email: "ana@example.com" };

describe("getNavigation", () => {
  it("offers Explorar, Entrar and Criar conta to visitors", () => {
    const nav = getNavigation(null);

    expect(nav.links.map((link) => link.label)).toEqual(["Explorar"]);
    expect(nav.actions.map((action) => action.label)).toEqual(["Entrar", "Criar conta"]);
  });

  it("offers Explorar, Minhas viagens, Favoritos, notificações, conta and Sair to signed-in users", () => {
    const nav = getNavigation(user);

    expect(nav.links.map((link) => link.label)).toEqual(["Explorar", "Minhas viagens", "Favoritos"]);
    expect(nav.links.find((link) => link.label === "Favoritos")?.href).toBe("/favoritos");
    expect(nav.actions.map((action) => action.kind)).toEqual(["notifications", "account", "logout"]);
  });

  it("never shows access options to signed-in users", () => {
    const kinds = getNavigation(user).actions.map((action) => action.kind);

    expect(kinds).not.toContain("login");
    expect(kinds).not.toContain("register");
  });

  it("never offers Sair to visitors", () => {
    const kinds = getNavigation(null).actions.map((action) => action.kind);

    expect(kinds).not.toContain("logout");
  });

  it("uses the user's initials for the account action", () => {
    const account = getNavigation(user).actions.find((action) => action.kind === "account");

    expect(account).toMatchObject({ initials: "AL" });
  });
});

describe("getInitials", () => {
  it.each([
    ["Ana Souza Lima", "AL"],
    ["ana", "A"],
    ["  joão   pedro ", "JP"],
    ["", "?"],
  ])("returns the initials of %j", (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });
});

describe("isActivePath", () => {
  it("matches the route itself and nested routes", () => {
    expect(isActivePath("/minhas-viagens", ROUTES.trips)).toBe(true);
    expect(isActivePath("/minhas-viagens/42", ROUTES.trips)).toBe(true);
  });

  it("does not match routes that only share a prefix", () => {
    expect(isActivePath("/explorar-mais", ROUTES.explore)).toBe(false);
  });

  it("matches the home route only exactly", () => {
    expect(isActivePath("/", ROUTES.home)).toBe(true);
    expect(isActivePath("/explorar", ROUTES.home)).toBe(false);
  });
});
