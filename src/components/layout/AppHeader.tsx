"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { logout } from "@/lib/auth/actions";
import type { SessionUser } from "@/lib/auth/session";
import { getNavigation, isActivePath, ROUTES, type NavAction } from "./navigation";
import { NotificationsPanel } from "./NotificationsPanel";
import styles from "./AppHeader.module.css";

type AppHeaderProps = {
  /** Signed-in user, or null for visitors. */
  user: SessionUser | null;
  /** Demo mode (component pages): the notifications panel loads no data. */
  preview?: boolean;
};

function cx(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {open ? (
        <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

type ActionLinkProps = { action: NavAction; pathname: string; user: SessionUser | null; preview: boolean };

function ActionLink({ action, pathname, user, preview }: ActionLinkProps) {
  if (action.kind === "logout") {
    return (
      <form action={logout}>
        <button type="submit" className={cx(styles.navLink, styles.navButton)}>
          {action.label}
        </button>
      </form>
    );
  }

  if (action.kind === "notifications") {
    return user ? <NotificationsPanel userId={user.id} preview={preview} /> : null;
  }

  const current = isActivePath(pathname, action.href) ? "page" : undefined;

  switch (action.kind) {
    case "login":
    case "register":
      return (
        <Link
          href={action.href}
          aria-current={current}
          className={styles.navLink}
        >
          {action.label}
        </Link>
      );
    case "account":
      return (
        <Link href={action.href} aria-current={current} className={styles.navLink}>
          <span className={styles.avatar} aria-hidden="true">
            {action.initials}
          </span>
          <span>{action.label}</span>
        </Link>
      );
  }
}

export function AppHeader({ user, preview = false }: AppHeaderProps) {
  const pathname = usePathname();
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  // Remembering the path the menu was opened on closes it automatically after navigation.
  const [openOnPath, setOpenOnPath] = useState<string | null>(null);
  const menuOpen = openOnPath === pathname;

  const { links, actions } = getNavigation(user);

  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      // A panel inside the menu (notifications) may have handled this Esc already.
      if (event.key === "Escape" && !event.defaultPrevented) {
        setOpenOnPath(null);
        toggleRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link href={ROUTES.home} className={styles.brand}>
          Viaja<span className={styles.brandAccent}>Junto</span>
        </Link>

        <button
          ref={toggleRef}
          type="button"
          className={styles.menuToggle}
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setOpenOnPath(menuOpen ? null : pathname)}
        >
          <MenuIcon open={menuOpen} />
          <span>{menuOpen ? "Fechar" : "Menu"}</span>
        </button>

        <div id={menuId} className={styles.menu} data-open={menuOpen}>
          <nav aria-label="Principal">
            <ul className={styles.list}>
              {links.map((link) => {
                const active = isActivePath(pathname, link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={styles.navLink}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <ul className={cx(styles.list, styles.actions)} aria-label={user ? "Sua conta" : "Acesso"}>
            {actions.map((action) => (
              <li key={action.kind}>
                <ActionLink action={action} pathname={pathname} user={user} preview={preview} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}
