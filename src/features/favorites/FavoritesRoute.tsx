import { redirect } from "next/navigation";
import { ROUTES } from "@/components/layout/navigation";
import { getSession } from "@/lib/auth/session";
import { FavoritesPage } from "./FavoritesPage";

/**
 * Favorites belong to an account, so visitors and expired sessions go to the
 * login. Reads the session, so it must render inside a <Suspense> boundary.
 */
export async function FavoritesRoute() {
  if (!(await getSession())) redirect(ROUTES.login);
  return <FavoritesPage />;
}
