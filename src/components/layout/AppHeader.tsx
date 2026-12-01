"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { SessionUser } from "@/lib/auth/session";
import buttonStyles from "@/components/ui/Button.module.css";
import { getNavigation, isActivePath, ROUTES, type NavAction } from "./navigation";
import styles from "./AppHeader.module.css";

type AppHeaderProps = {
  /** Signed-in user, or null for visitors. */
  user: SessionUser | null;
};

function cx(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function BellIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 3a6 6 0 0 0-6 6v3.6L4.3 15.5A1 1 0 0 0 5.2 17h13.6a1 1 0 0 0 .9-1.5L18 12.6V9a6 6 0 0 0-6-6Zm0 19a2.5 2.5 0 0 0 2.4-2h-4.8a2.5 2.5 0 0 0 2.4 2Z"
        fill="currentColor"
      />
    </svg>
  );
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

function ActionLink({ action, active }: { action: NavAction; active: boolean }) {
  const current = active ? "page" : undefined;

  switch (action.kind) {
    case "login":
      return (
        <Link
          href={action.href}
          aria-current={current}
          className={cx(buttonStyles.button, buttonStyles.secondary, styles.actionButton)}
        >
          {action.label}
        </Link>
      );
    case "register":
      return (
        <Link
          href={action.href}
          aria-current={current}
          className={cx(buttonStyles.button, buttonStyles.primary, styles.actionButton)}
        >
          {action.label}
        </Link>
      );
    case "notifications":
      return (
        <Link href={action.href} aria-current={current} className={styles.navLink}>
          <BellIcon />
          <span>{action.label}</span>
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

export function AppHeader({ user }: AppHeaderProps) {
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
      if (event.key === "Escape") {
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
                <ActionLink action={action} active={isActivePath(pathname, action.href)} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}
