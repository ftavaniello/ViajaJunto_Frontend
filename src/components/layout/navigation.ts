import type { SessionUser } from "@/lib/auth/session";

export type NavLink = {
  href: string;
  label: string;
};

export type NavAction =
  | { kind: "login" | "register"; href: string; label: string }
  /** Opens the notifications panel in the header; there is no separate page. */
  | { kind: "notifications"; label: string }
  | { kind: "account"; href: string; label: string; initials: string }
  /** Submits the logout Server Action instead of navigating. */
  | { kind: "logout"; label: string };

export type Navigation = {
  /** Main sections, shown as navigation links. */
  links: NavLink[];
  /** Access and personal actions, shown at the end of the header. */
  actions: NavAction[];
};

/** Planned routes; each page is delivered by its own issue. */
export const ROUTES = {
  home: "/",
  explore: "/explorar",
  login: "/entrar",
  register: "/criar-conta",
  trips: "/minhas-viagens",
  favorites: "/favoritos",
  account: "/conta",
} as const;

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/** Header options for visitors (user = null) and authenticated users. */
export function getNavigation(user: SessionUser | null): Navigation {
  const explore: NavLink = { href: ROUTES.explore, label: "Explorar" };

  if (!user) {
    return {
      links: [explore],
      actions: [
        { kind: "login", href: ROUTES.login, label: "Entrar" },
        { kind: "register", href: ROUTES.register, label: "Criar conta" },
      ],
    };
  }

  return {
    links: [
      explore,
      { href: ROUTES.trips, label: "Minhas viagens" },
      { href: ROUTES.favorites, label: "Favoritos" },
    ],
    actions: [
      { kind: "notifications", label: "Notificações" },
      {
        kind: "account",
        href: ROUTES.account,
        label: "Conta",
        initials: getInitials(user.name),
      },
      { kind: "logout", label: "Sair" },
    ],
  };
}

/** A link is active on its own route and on nested routes (e.g. /minhas-viagens/123). */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === ROUTES.home) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
