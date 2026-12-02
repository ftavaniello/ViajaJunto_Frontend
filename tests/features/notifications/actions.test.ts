import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";

const { cookieStore, get, patch } = vi.hoisted(() => ({
  cookieStore: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: { get, patch, post: vi.fn(), delete: vi.fn() },
}));

const { getUnreadCount, listNotifications, markAllAsRead, markAsRead } = await import(
  "@/features/notifications/actions"
);

beforeEach(() => {
  cookieStore.get.mockReturnValue({ value: "jwt" });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("notification actions", () => {
  it("returns the unread count", async () => {
    get.mockResolvedValue({ unread: 3 });

    expect(await getUnreadCount()).toEqual({ data: 3 });
    expect(get).toHaveBeenCalledWith("/notifications/unread-count", { token: "jwt" });
  });

  it("lists a page of 10 notifications", async () => {
    const page = { data: [], meta: { page: 2, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrevious: true } };
    get.mockResolvedValue(page);

    expect(await listNotifications(2)).toEqual({ data: page });
    expect(get).toHaveBeenCalledWith("/notifications?page=2&limit=10", { token: "jwt" });
  });

  it("marks one or all notifications as read", async () => {
    patch.mockResolvedValue({});

    expect(await markAsRead("a/b")).toEqual({ data: true });
    expect(patch).toHaveBeenCalledWith("/notifications/a%2Fb/read", undefined, { token: "jwt" });
    expect(await markAllAsRead()).toEqual({ data: true });
    expect(patch).toHaveBeenCalledWith("/notifications/read-all", undefined, { token: "jwt" });
  });

  it("asks to sign in again without a session or with an expired token", async () => {
    cookieStore.get.mockReturnValue(undefined);
    expect(await getUnreadCount()).toEqual({ error: "Sua sessão expirou. Entre novamente." });
    expect(get).not.toHaveBeenCalled();

    cookieStore.get.mockReturnValue({ value: "jwt" });
    get.mockRejectedValue(new ApiError("http", "Unauthorized", { status: 401 }));
    expect(await listNotifications(1)).toEqual({ error: "Sua sessão expirou. Entre novamente." });
  });

  it("keeps the client's Portuguese message for network failures", async () => {
    patch.mockRejectedValue(new ApiError("network", "Não foi possível conectar ao servidor."));

    expect(await markAllAsRead()).toEqual({ error: "Não foi possível conectar ao servidor." });
  });
});
