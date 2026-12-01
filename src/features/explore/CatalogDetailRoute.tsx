import { LoadingState } from "@/components/ui/Feedback";
import { CatalogDetail } from "./CatalogDetail";
import type { CatalogKind } from "./catalog";
import styles from "./explore.module.css";

type CatalogDetailRouteProps = {
  params: Promise<{ id: string }>;
  kind: CatalogKind;
};

/**
 * Reads the id from the URL and renders the details screen.
 *
 * With Cache Components, `params` is request data in a dynamic route, so it
 * must be awaited inside <Suspense>; awaiting it at the top of the page makes
 * the build fail. Pages pass the promise here instead of awaiting it.
 */
export async function CatalogDetailRoute({ params, kind }: CatalogDetailRouteProps) {
  const { id } = await params;
  return <CatalogDetail id={id} kind={kind} />;
}

/** Shown while the id is read; matches the screen's own loading state. */
export function CatalogDetailFallback() {
  return (
    <div className={styles.page}>
      <LoadingState message="Carregando lugar..." />
    </div>
  );
}
