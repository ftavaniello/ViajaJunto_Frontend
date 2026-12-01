import { cookies } from "next/headers";
import { cache } from "react";
import { api } from "@/lib/api";

/** Authenticated user data needed by shared UI such as the header. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
};

/** httpOnly cookie that holds the backend access token. */
export const SESSION_COOKIE = "viajajunto_session";

/** Access token of the current request, if any. Server only. */
export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/**
 * Returns the signed-in user, or null for visitors.
 *
 * Reads the session cookie and confirms it with `GET /auth/me`. An expired or
 * revoked token, or a backend that cannot be reached, is treated as a visitor.
 * Reads the request, so callers must render inside a <Suspense> boundary.
 * Memoized per request, so the header and the page share one lookup.
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = await getSessionToken();
  if (!token) return null;

  try {
    const user = await api.get<SessionUser>("/auth/me", { token });
    return { id: user.id, name: user.name, email: user.email };
  } catch {
    return null;
  }
});
