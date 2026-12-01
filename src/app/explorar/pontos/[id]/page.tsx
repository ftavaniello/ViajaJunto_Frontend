import { Suspense } from "react";
import { CatalogDetailFallback, CatalogDetailRoute } from "@/features/explore/CatalogDetailRoute";

export default function TouristSpotPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<CatalogDetailFallback />}>
      <CatalogDetailRoute params={params} kind="tourist-spots" />
    </Suspense>
  );
}
