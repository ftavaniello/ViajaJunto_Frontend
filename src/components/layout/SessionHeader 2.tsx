import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { AppHeader } from "./AppHeader";
import { ROUTES } from "./navigation";
import styles from "./AppHeader.module.css";

/** Header for the current session. Reads the request, so render it inside <Suspense>. */
export async function SessionHeader() {
  const user = await getSession();
  return <AppHeader user={user} />;
}

/**
 * Shown while the session loads: brand only, so neither the visitor nor the
 * signed-in options flash before the real state is known.
 */
export function SessionHeaderFallback() {
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link href={ROUTES.home} className={styles.brand}>
          Viaja<span className={styles.brandAccent}>Junto</span>
        </Link>
      </div>
    </header>
  );
}
