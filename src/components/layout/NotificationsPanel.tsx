"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/Feedback";
import { getUnreadCount, listNotifications, markAllAsRead, markAsRead } from "@/features/notifications/actions";
import { describeNotification, formatRelativeTime } from "@/features/notifications/describe";
import type { Notification } from "@/features/notifications/types";
import headerStyles from "./AppHeader.module.css";
import styles from "./NotificationsPanel.module.css";

/** How often the unread count is refreshed while the tab is visible. */
export const UNREAD_POLL_MS = 60_000;

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: Notification[]; page: number; hasNext: boolean };

function BellIcon() {
  return (
    <svg className={headerStyles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 3a6 6 0 0 0-6 6v3.6L4.3 15.5A1 1 0 0 0 5.2 17h13.6a1 1 0 0 0 .9-1.5L18 12.6V9a6 6 0 0 0-6-6Zm0 19a2.5 2.5 0 0 0 2.4-2h-4.8a2.5 2.5 0 0 0 2.4 2Z"
        fill="currentColor"
      />
    </svg>
  );
}

function unreadLabel(count: number): string {
  return count === 1 ? "1 não lida" : `${count} não lidas`;
}

function mergePages(current: Notification[], next: Notification[]): Notification[] {
  // Unread items come first, so reading one can shift the pages; skip repeats.
  const seen = new Set(current.map((item) => item.id));
  return [...current, ...next.filter((item) => !seen.has(item.id))];
}

/**
 * Bell in the header with the unread count. Opens a small panel with the
 * latest notifications, marks them as read and leads to the related trip.
 */
export function NotificationsPanel({ userId, preview = false }: { userId: string; preview?: boolean }) {
  const pathname = usePathname();
  const panelId = useId();
  const headingId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const lastCount = useRef<number | null>(null);

  // Remembering the path the panel was opened on closes it after navigation.
  const [openOnPath, setOpenOnPath] = useState<string | null>(null);
  const open = openOnPath === pathname;
  const [count, setCount] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [list, setList] = useState<ListState>({ status: "loading" });
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState("");

  const updateCount = useCallback((next: number) => {
    const previous = lastCount.current;
    lastCount.current = next;
    setCount(next);
    if (previous !== null && next > previous) {
      setAnnouncement(`Você tem ${next === 1 ? "1 notificação não lida" : `${next} notificações não lidas`}.`);
    }
  }, []);

  /*
   * Marking as read updates the count optimistically. A count requested while
   * a mark is in flight may come back with the old number, so it is ignored;
   * the count is fetched again once the mark finishes.
   */
  const pendingMarks = useRef(0);
  const markVersion = useRef(0);

  /** Fetches the unread count; resolves to null when it failed or is stale. */
  const fetchCount = useCallback(async (): Promise<number | null> => {
    const version = markVersion.current;
    try {
      const result = await getUnreadCount();
      const stale = pendingMarks.current > 0 || version !== markVersion.current;
      // On failure the last known count stays; the badge is not essential.
      return result.data === undefined || stale ? null : result.data;
    } catch {
      return null;
    }
  }, []);

  const refreshCount = useCallback(async () => {
    const next = await fetchCount();
    if (next !== null) updateCount(next);
  }, [fetchCount, updateCount]);

  /** Runs a mark-as-read request, then re-syncs the count with the server. */
  const runMark = useCallback(
    async <T,>(request: () => Promise<T>): Promise<T> => {
      pendingMarks.current += 1;
      markVersion.current += 1;
      try {
        return await request();
      } finally {
        pendingMarks.current -= 1;
        markVersion.current += 1;
        void refreshCount();
      }
    },
    [refreshCount],
  );

  // Count on load and after each navigation.
  useEffect(() => {
    if (preview) return;
    let active = true;
    fetchCount().then((next) => {
      if (active && next !== null) updateCount(next);
    });
    return () => {
      active = false;
    };
  }, [pathname, fetchCount, updateCount, preview]);

  // Keep the count fresh while the tab is visible.
  useEffect(() => {
    if (preview) return;
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void refreshCount();
    };
    const timer = window.setInterval(refreshIfVisible, UNREAD_POLL_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [refreshCount, preview]);

  // Close when clicking outside the bell and the panel.
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpenOnPath(null);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  async function loadPage(page: number) {
    setActionError("");
    if (page === 1) setList({ status: "loading" });
    else setLoadingMore(true);

    let result;
    try {
      result = await listNotifications(page);
    } catch {
      result = { error: "Não foi possível conectar. Tente novamente." };
    }
    setLoadingMore(false);

    if (result.error !== undefined || !result.data) {
      if (page === 1) setList({ status: "error", message: result.error ?? "" });
      else setActionError(result.error ?? "");
      return;
    }

    const { data, meta } = result.data;
    setList((current) => ({
      status: "ready",
      items: page === 1 || current.status !== "ready" ? data : mergePages(current.items, data),
      page,
      hasNext: meta.hasNext,
    }));
  }

  function toggle() {
    if (open) {
      setOpenOnPath(null);
      return;
    }
    setOpenOnPath(pathname);
    if (preview) return;
    void loadPage(1);
    void refreshCount();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Escape" || !open) return;
    // Tells the mobile menu, which also listens for Esc, that this one is handled.
    event.preventDefault();
    setOpenOnPath(null);
    buttonRef.current?.focus();
  }

  function markLocally(predicate: (item: Notification) => boolean) {
    setList((current) =>
      current.status === "ready"
        ? { ...current, items: current.items.map((item) => (predicate(item) ? { ...item, read: true } : item)) }
        : current,
    );
  }

  function openNotification(notification: Notification, href: string | undefined) {
    if (!notification.read) {
      markLocally((item) => item.id === notification.id);
      if (count !== null) updateCount(Math.max(0, count - 1));
      // Fire and forget; runMark re-syncs the count with the server afterwards.
      runMark(() => markAsRead(notification.id)).catch(() => {});
    }
    if (href) setOpenOnPath(null);
  }

  async function handleMarkAll() {
    setMarkingAll(true);
    setActionError("");
    let result;
    try {
      result = await runMark(markAllAsRead);
    } catch {
      result = { error: "Não foi possível conectar. Tente novamente." };
    }
    setMarkingAll(false);
    if (result.error) {
      setActionError(result.error);
      return;
    }
    markLocally(() => true);
    updateCount(0);
  }

  const hasUnread = (count ?? 0) > 0;
  const badge = count === null || count === 0 ? null : count > 99 ? "99+" : String(count);

  return (
    <div ref={rootRef} className={styles.root} onKeyDown={handleKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        className={`${headerStyles.navLink} ${headerStyles.navButton}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
      >
        <span className={styles.bell}>
          <BellIcon />
          {badge && <span className={styles.badge} aria-hidden="true">{badge}</span>}
        </span>
        <span>Notificações</span>
        {hasUnread && <span className={styles.srOnly}>, {unreadLabel(count!)}</span>}
      </button>
      <p className={styles.srOnly} aria-live="polite">{announcement}</p>

      <div id={panelId} className={styles.panel} role="region" aria-labelledby={headingId} hidden={!open}>
        {open && preview && (
          <>
            <h2 id={headingId} className={styles.title}>Notificações</h2>
            <EmptyState
              title="Painel de demonstração"
              description="Nesta página de exemplo, o painel não carrega notificações reais."
            />
          </>
        )}
        {open && !preview && (
          <>
            <div className={styles.panelHeader}>
              <h2 id={headingId} className={styles.title}>Notificações</h2>
              {hasUnread && list.status === "ready" && (
                <Button variant="text" className={styles.markAll} loading={markingAll} onClick={handleMarkAll}>
                  Marcar todas como lidas
                </Button>
              )}
            </div>

            {actionError && <p className={styles.error} role="alert">{actionError}</p>}

            {list.status === "loading" && <LoadingState message="Carregando notificações..." />}
            {list.status === "error" && (
              <ErrorState
                title="Não foi possível carregar as notificações"
                description={list.message}
                action={<Button variant="text" onClick={() => void loadPage(1)}>Tentar novamente</Button>}
              />
            )}
            {list.status === "ready" && list.items.length === 0 && (
              <EmptyState
                title="Nenhuma notificação por enquanto"
                description="Avisaremos aqui quando houver novidades nas suas viagens e sugestões."
              />
            )}
            {list.status === "ready" && list.items.length > 0 && (
              <ul className={styles.list} aria-label="Notificações recentes">
                {list.items.map((notification) => {
                  const view = describeNotification(notification, userId);
                  const content = (
                    <>
                      <span className={styles.dot} aria-hidden="true" />
                      <span className={styles.body}>
                        {!notification.read && <span className={styles.srOnly}>Não lida: </span>}
                        <span className={styles.text}>{view.text}</span>
                        {view.detail && <span className={styles.detail}>{view.detail}</span>}
                        <time className={styles.time} dateTime={notification.createdAt}>
                          {formatRelativeTime(notification.createdAt)}
                        </time>
                      </span>
                    </>
                  );
                  return (
                    <li key={notification.id}>
                      {view.href ? (
                        <Link
                          href={view.href}
                          className={styles.item}
                          data-unread={!notification.read}
                          onClick={() => openNotification(notification, view.href)}
                        >
                          {content}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className={styles.item}
                          data-unread={!notification.read}
                          onClick={() => openNotification(notification, undefined)}
                        >
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {list.status === "ready" && list.hasNext && (
              <div className={styles.footer}>
                <Button variant="secondary" loading={loadingMore} onClick={() => void loadPage(list.page + 1)}>
                  Carregar mais
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
