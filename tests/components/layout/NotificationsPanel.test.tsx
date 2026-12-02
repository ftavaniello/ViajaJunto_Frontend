// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Notification, NotificationPage } from "@/features/notifications/types";

const { actions, navigation } = vi.hoisted(() => ({
  actions: {
    getUnreadCount: vi.fn(),
    listNotifications: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  },
  navigation: { pathname: "/explorar" },
}));

vi.mock("@/features/notifications/actions", () => actions);
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

const { NotificationsPanel } = await import("@/components/layout/NotificationsPanel");

function item(id: string, extra: Partial<Notification> = {}): Notification {
  return {
    id,
    tripId: "trip-1",
    type: "EXPENSE_ADDED",
    actorId: "user-ana",
    payload: { actorName: "Ana", tripName: "Férias no Sul", description: `Despesa ${id}` },
    read: false,
    readAt: null,
    createdAt: new Date().toISOString(),
    ...extra,
  };
}

function page(items: Notification[], hasNext = false, number = 1): { data: NotificationPage } {
  return {
    data: { data: items, meta: { page: number, limit: 10, total: items.length, totalPages: 1, hasNext, hasPrevious: number > 1 } },
  };
}

const bell = () => screen.getByRole("button", { name: /^Notificações/ });
const panel = () => screen.getByRole("region", { name: "Notificações" });

beforeEach(() => {
  navigation.pathname = "/explorar";
  actions.getUnreadCount.mockResolvedValue({ data: 2 });
  actions.listNotifications.mockResolvedValue(page([item("a"), item("b", { read: true })]));
  actions.markAsRead.mockResolvedValue({ data: true });
  actions.markAllAsRead.mockResolvedValue({ data: true });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("NotificationsPanel", () => {
  it("shows the unread count on the bell and in its accessible name", async () => {
    render(<NotificationsPanel userId="me" />);

    await waitFor(() => expect(bell().textContent).toContain("2 não lidas"));
    expect(bell().getAttribute("aria-expanded")).toBe("false");
    expect(bell().querySelector('[aria-hidden="true"]:not(svg)')?.textContent).toBe("2");
  });

  it("shows no badge without unread notifications", async () => {
    actions.getUnreadCount.mockResolvedValue({ data: 0 });
    render(<NotificationsPanel userId="me" />);

    await waitFor(() => expect(actions.getUnreadCount).toHaveBeenCalled());
    expect(bell().textContent).toBe("Notificações");
  });

  it("opens a panel with the latest notifications, unread ones marked", async () => {
    render(<NotificationsPanel userId="me" />);

    await userEvent.click(bell());

    expect(bell().getAttribute("aria-expanded")).toBe("true");
    const items = await within(panel()).findAllByRole("link");
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain("Não lida:");
    expect(items[0].textContent).toContain("Ana adicionou a despesa “Despesa a” na viagem Férias no Sul");
    expect(items[0].getAttribute("href")).toBe("/minhas-viagens/trip-1");
    expect(items[1].textContent).not.toContain("Não lida:");
    expect(actions.listNotifications).toHaveBeenCalledWith(1);
  });

  it("closes with Esc, returns focus to the bell and tells the menu it was handled", async () => {
    render(<NotificationsPanel userId="me" />);
    await userEvent.click(bell());
    await within(panel()).findAllByRole("link");

    const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    within(panel()).getAllByRole("link")[0].dispatchEvent(event);

    await waitFor(() => expect(bell().getAttribute("aria-expanded")).toBe("false"));
    expect(document.activeElement).toBe(bell());
    expect(event.defaultPrevented).toBe(true);
  });

  it("closes when clicking outside", async () => {
    render(
      <>
        <NotificationsPanel userId="me" />
        <p>Fora</p>
      </>,
    );
    await userEvent.click(bell());

    fireEvent.pointerDown(screen.getByText("Fora"));

    expect(bell().getAttribute("aria-expanded")).toBe("false");
  });

  it("closes after navigating to another page", async () => {
    const { rerender } = render(<NotificationsPanel userId="me" />);
    await userEvent.click(bell());

    navigation.pathname = "/minhas-viagens";
    rerender(<NotificationsPanel userId="me" />);

    expect(bell().getAttribute("aria-expanded")).toBe("false");
  });

  it("marks a notification as read when it is opened", async () => {
    render(<NotificationsPanel userId="me" />);
    await waitFor(() => expect(bell().textContent).toContain("2 não lidas"));
    actions.getUnreadCount.mockResolvedValue({ data: 1 });
    await userEvent.click(bell());
    const [first] = await within(panel()).findAllByRole("link");

    first.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(first);

    expect(actions.markAsRead).toHaveBeenCalledWith("a");
    await waitFor(() => expect(bell().textContent).toContain("1 não lida"));
    // Following the link closes the panel.
    expect(bell().getAttribute("aria-expanded")).toBe("false");
  });

  it("marks a notification without a page as read and keeps the panel open", async () => {
    const moderation = item("m", {
      tripId: null,
      type: "SUBMISSION_APPROVED",
      payload: { catalog: "DESTINATION", subjectName: "Gramado" },
    });
    actions.listNotifications.mockResolvedValue(page([moderation]));
    render(<NotificationsPanel userId="me" />);
    await userEvent.click(bell());

    const button = await within(panel()).findByRole("button", { name: /Gramado/ });
    await userEvent.click(button);

    expect(actions.markAsRead).toHaveBeenCalledWith("m");
    expect(button.getAttribute("data-unread")).toBe("false");
    expect(bell().getAttribute("aria-expanded")).toBe("true");
  });

  it("marks every notification as read", async () => {
    render(<NotificationsPanel userId="me" />);
    await waitFor(() => expect(bell().textContent).toContain("2 não lidas"));
    await userEvent.click(bell());
    await within(panel()).findAllByRole("link");
    actions.getUnreadCount.mockResolvedValue({ data: 0 });

    await userEvent.click(within(panel()).getByRole("button", { name: "Marcar todas como lidas" }));

    expect(actions.markAllAsRead).toHaveBeenCalled();
    await waitFor(() => expect(bell().textContent).toBe("Notificações"));
    expect(panel().querySelectorAll('[data-unread="true"]')).toHaveLength(0);
  });

  it("loads more notifications", async () => {
    actions.listNotifications
      .mockResolvedValueOnce(page([item("a")], true))
      .mockResolvedValueOnce(page([item("a"), item("c")], false, 2));
    render(<NotificationsPanel userId="me" />);
    await userEvent.click(bell());

    await userEvent.click(await within(panel()).findByRole("button", { name: "Carregar mais" }));

    await waitFor(() => expect(within(panel()).getAllByRole("link")).toHaveLength(2));
    expect(actions.listNotifications).toHaveBeenLastCalledWith(2);
    expect(within(panel()).queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });

  it("explains when there are no notifications", async () => {
    actions.listNotifications.mockResolvedValue(page([]));
    render(<NotificationsPanel userId="me" />);

    await userEvent.click(bell());

    expect(await within(panel()).findByText("Nenhuma notificação por enquanto")).toBeTruthy();
  });

  it("shows the error and retries", async () => {
    actions.listNotifications.mockResolvedValueOnce({ error: "Não foi possível conectar ao servidor." });
    render(<NotificationsPanel userId="me" />);
    await userEvent.click(bell());

    expect((await within(panel()).findByRole("alert")).textContent).toContain("Não foi possível conectar ao servidor.");
    await userEvent.click(within(panel()).getByRole("button", { name: "Tentar novamente" }));

    expect(await within(panel()).findAllByRole("link")).toHaveLength(2);
  });

  it("loads nothing in preview mode", async () => {
    render(<NotificationsPanel userId="me" preview />);

    await userEvent.click(bell());

    expect(within(panel()).getByText("Painel de demonstração")).toBeTruthy();
    expect(actions.getUnreadCount).not.toHaveBeenCalled();
    expect(actions.listNotifications).not.toHaveBeenCalled();
  });
});
