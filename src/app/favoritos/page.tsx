import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoadingState } from "@/components/ui/Feedback";
import { FavoritesRoute } from "@/features/favorites/FavoritesRoute";

export const metadata: Metadata = { title: "Favoritos | ViajaJunto" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoadingState message="Carregando favoritos..." />}>
      <FavoritesRoute />
    </Suspense>
  );
}
