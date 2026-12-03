import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";

const { cookieStore, get } = vi.hoisted(() => ({ cookieStore: { get: vi.fn() }, get: vi.fn() }));

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: { get },
}));

const { getSession } = await import("@/lib/auth/session");

afterEach(() => {
  vi.clearAllMocks();
});

describe("getSession", () => {
  it("treats requests without the cookie as visitors, without calling the backend", async () => {
    cookieStore.get.mockReturnValue(undefined);

    await expect(getSession()).resolves.toBeNull();
    expect(get).not.toHaveBeenCalled();
  });

  it("returns only the fields the UI needs from GET /auth/me", async () => {
    cookieStore.get.mockReturnValue({ value: "jwt" });
    get.mockResolvedValue({
      id: "1",
      name: "Ana Souza",
      email: "ana@example.com",
      role: "USER",
      createdAt: "2026-03-14T18:22:05.000Z",
    });

    await expect(getSession()).resolves.toEqual({ id: "1", name: "Ana Souza", email: "ana@example.com" });
    expect(get).toHaveBeenCalledWith("/auth/me", { token: "jwt" });
  });

  it.each([
    ["an expired or revoked token", new ApiError("http", "Unauthorized", { status: 401 })],
    ["a deleted account", new ApiError("http", "Not Found", { status: 404 })],
    ["an unreachable backend", new ApiError("network", "Sem conexão")],
  ])("treats %s as a visitor", async (_case, error) => {
    cookieStore.get.mockReturnValue({ value: "jwt" });
    get.mockRejectedValue(error);

    await expect(getSession()).resolves.toBeNull();
  });
});
