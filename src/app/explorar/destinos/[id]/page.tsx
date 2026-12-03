import { Suspense } from "react";
import { CatalogDetailFallback, CatalogDetailRoute } from "@/features/explore/CatalogDetailRoute";
import { FavoritesProvider } from "@/features/favorites/FavoritesProvider";

export default function DestinationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FavoritesProvider>
      <Suspense fallback={<CatalogDetailFallback />}>
        <CatalogDetailRoute params={params} kind="destinations" />
      </Suspense>
    </FavoritesProvider>
  );
}
