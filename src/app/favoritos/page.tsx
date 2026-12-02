import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/ui/Feedback";
import { FavoritesRoute } from "@/features/favorites/FavoritesRoute";

export const metadata: Metadata = { title: "Favoritos | ViajaJunto" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingState message="Carregando favoritos..." />}>
      <FavoritesRoute />
    </Suspense>
  );
}
