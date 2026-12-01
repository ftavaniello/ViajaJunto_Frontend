import { afterEach, describe, expect, it, vi } from "vitest";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));

vi.mock("@/lib/auth/session", () => ({ getSession }));
// redirect() throws in Next.js; the mock does the same so nothing renders after it.
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const { RedirectIfSignedIn } = await import("@/components/auth/RedirectIfSignedIn");

afterEach(() => {
  vi.clearAllMocks();
});

describe("RedirectIfSignedIn", () => {
  it("renders its children for visitors", async () => {
    getSession.mockResolvedValue(null);

    await expect(RedirectIfSignedIn({ children: "formulário" })).resolves.toBe("formulário");
  });

  it("sends signed-in users to Minhas viagens", async () => {
    getSession.mockResolvedValue({ id: "1", name: "Ana", email: "ana@example.com" });

    await expect(RedirectIfSignedIn({ children: "formulário" })).rejects.toThrow("REDIRECT:/minhas-viagens");
  });
});
