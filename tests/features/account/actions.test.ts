import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";

const { cookieStore, patch, del, refresh, getSession } = vi.hoisted(() => ({
  cookieStore: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  patch: vi.fn(),
  del: vi.fn(),
  refresh: vi.fn(),
  getSession: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  getSession,
}));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: { patch, delete: del, get: vi.fn(), post: vi.fn() },
}));

const { deleteAccount, updateProfile } = await import("@/features/account/actions");
const { SESSION_COOKIE } = await import("@/lib/auth/session");

const user = { id: "user-1", name: "Ana Souza", email: "ana@example.com" };
const profile = { ...user, role: "USER", createdAt: "2026-12-02T20:06:17.732Z" };

beforeEach(() => {
  cookieStore.get.mockReturnValue({ value: "jwt" });
  getSession.mockResolvedValue(user);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("updateProfile", () => {
  it("sends only the changed fields for the session's own account and refreshes the page", async () => {
    patch.mockResolvedValue({ ...profile, name: "Ana Lima" });

    const result = await updateProfile({ name: " Ana Lima ", email: "ANA@example.com" });

    expect(patch).toHaveBeenCalledWith("/users/user-1", { name: "Ana Lima" }, { token: "jwt" });
    expect(result).toEqual({ data: { ...profile, name: "Ana Lima" } });
    expect(refresh).toHaveBeenCalled();
  });

  it("does not call the API when nothing changed", async () => {
    const result = await updateProfile({ name: "Ana Souza", email: "ana@example.com" });

    expect(result).toEqual({ data: null });
    expect(patch).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("rejects invalid data without calling the API", async () => {
    const result = await updateProfile({ name: "A", email: "ana@example.com" });

    expect(result.error).toBeTruthy();
    expect(patch).not.toHaveBeenCalled();
  });

  it("explains that the email is already in use", async () => {
    patch.mockRejectedValue(new ApiError("http", "Email already in use", { status: 409 }));

    const result = await updateProfile({ name: "Ana Souza", email: "bia@example.com" });

    expect(result).toEqual({ error: "Já existe uma conta com este e-mail." });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("asks to sign in again without a session", async () => {
    getSession.mockResolvedValue(null);

    const result = await updateProfile({ name: "Ana Lima", email: "ana@example.com" });

    expect(result).toEqual({ error: "Sua sessão expirou. Entre novamente." });
    expect(patch).not.toHaveBeenCalled();
  });

  it("keeps the client's Portuguese message for network failures", async () => {
    patch.mockRejectedValue(new ApiError("network", "Não foi possível conectar ao servidor."));

    const result = await updateProfile({ name: "Ana Lima", email: "ana@example.com" });

    expect(result).toEqual({ error: "Não foi possível conectar ao servidor." });
  });
});

describe("deleteAccount", () => {
  it("deletes the session's own account and ends the local session", async () => {
    del.mockResolvedValue(undefined);

    const result = await deleteAccount();

    expect(del).toHaveBeenCalledWith("/users/user-1", { token: "jwt" });
    expect(cookieStore.delete).toHaveBeenCalledWith(SESSION_COOKIE);
    expect(result).toEqual({ data: true });
  });

  it("explains why an account that owns trips cannot be deleted", async () => {
    del.mockRejectedValue(new ApiError("http", "Conflict", { status: 409 }));

    const result = await deleteAccount();

    expect(result.error).toMatch(/dono de viagens/);
    expect(cookieStore.delete).not.toHaveBeenCalled();
  });

  it("asks to sign in again when the token expired", async () => {
    del.mockRejectedValue(new ApiError("http", "Unauthorized", { status: 401 }));

    const result = await deleteAccount();

    expect(result).toEqual({ error: "Sua sessão expirou. Entre novamente." });
  });
});
