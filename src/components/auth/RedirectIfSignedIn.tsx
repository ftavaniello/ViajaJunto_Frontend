import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ROUTES } from "@/components/layout/navigation";
import { getSession } from "@/lib/auth/session";

/**
 * Renders its children only for visitors; signed-in users go to Minhas viagens.
 * Reads the session, so render it inside <Suspense>.
 */
export async function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  if (await getSession()) redirect(ROUTES.trips);
  return children;
}
