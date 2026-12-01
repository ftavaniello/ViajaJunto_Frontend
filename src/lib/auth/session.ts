/** Authenticated user data needed by shared UI such as the header. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
};

/**
 * Returns the signed-in user, or null for visitors.
 *
 * Authentication is not integrated yet, so every request is treated as a
 * visitor. The login issue replaces this body with the real session lookup
 * (stored token + `GET /auth/me`); callers already handle both cases.
 */
export async function getSession(): Promise<SessionUser | null> {
  return null;
}
