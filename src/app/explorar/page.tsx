import { ExplorePage } from "@/features/explore/ExplorePage";
import { FavoritesProvider } from "@/features/favorites/FavoritesProvider";

export default function Page() {
  return (
    <FavoritesProvider>
      <ExplorePage />
    </FavoritesProvider>
  );
}
