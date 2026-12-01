import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";

const { cookieStore, post } = vi.hoisted(() => ({
  cookieStore: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  post: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
// redirect() throws in Next.js; the mock does the same so code after it never runs.
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: { post, get: vi.fn() },
}));

const { login, logout, register } = await import("@/lib/auth/actions");
const { SESSION_COOKIE } = await import("@/lib/auth/session");

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

const token = { accessToken: "jwt", tokenType: "Bearer", expiresIn: 3600 };

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "test");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("login", () => {
  it("stores the token in an httpOnly cookie and goes to Minhas viagens", async () => {
    post.mockResolvedValue(token);

    await expect(
      login({}, form({ email: " ana@example.com ", password: "segredo" })),
    ).rejects.toThrow("REDIRECT:/minhas-viagens");

    expect(post).toHaveBeenCalledWith("/auth/login", { email: "ana@example.com", password: "segredo" });
    expect(cookieStore.set).toHaveBeenCalledWith(SESSION_COOKIE, "jwt", {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
      maxAge: 3600,
    });
  });

  it("returns a Portuguese message for wrong credentials", async () => {
    post.mockRejectedValue(new ApiError("http", "Invalid email or password", { status: 401 }));

    await expect(login({}, form({ email: "ana@example.com", password: "errada" }))).resolves.toEqual({
      error: "E-mail ou senha incorretos.",
    });
    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it("does not call the backend with invalid data", async () => {
    await expect(login({}, form({ email: "", password: "" }))).resolves.toHaveProperty("error");
    expect(post).not.toHaveBeenCalled();
  });
});

describe("register", () => {
  const valid = { name: " Ana Souza ", email: "ana@example.com", password: "viaja-junto-2026" };

  it("signs the new account in and goes to Minhas viagens", async () => {
    post.mockResolvedValue(token);

    await expect(register({}, form(valid))).rejects.toThrow("REDIRECT:/minhas-viagens");

    expect(post).toHaveBeenCalledWith("/auth/register", { ...valid, name: "Ana Souza" });
    expect(cookieStore.set).toHaveBeenCalledWith(SESSION_COOKIE, "jwt", expect.objectContaining({ httpOnly: true }));
  });

  it("returns a Portuguese message when the email is in use", async () => {
    post.mockRejectedValue(new ApiError("http", "An account with this email already exists", { status: 409 }));

    await expect(register({}, form(valid))).resolves.toEqual({
      error: "Já existe uma conta com este e-mail.",
    });
  });

  it("does not call the backend with a short password", async () => {
    await expect(register({}, form({ ...valid, password: "curta" }))).resolves.toHaveProperty("error");
    expect(post).not.toHaveBeenCalled();
  });
});

describe("logout", () => {
  it("ends the session in the backend, clears the cookie and goes home", async () => {
    cookieStore.get.mockReturnValue({ value: "jwt" });
    post.mockResolvedValue(undefined);

    await expect(logout()).rejects.toThrow("REDIRECT:/");

    expect(post).toHaveBeenCalledWith("/auth/logout", undefined, { token: "jwt" });
    expect(cookieStore.delete).toHaveBeenCalledWith(SESSION_COOKIE);
  });

  it("clears the cookie even when the backend rejects the token", async () => {
    cookieStore.get.mockReturnValue({ value: "expirado" });
    post.mockRejectedValue(new ApiError("http", "Unauthorized", { status: 401 }));

    await expect(logout()).rejects.toThrow("REDIRECT:/");
    expect(cookieStore.delete).toHaveBeenCalledWith(SESSION_COOKIE);
  });

  it("skips the backend without a session", async () => {
    cookieStore.get.mockReturnValue(undefined);

    await expect(logout()).rejects.toThrow("REDIRECT:/");
    expect(post).not.toHaveBeenCalled();
  });
});
