"use client";

import { Button } from "@/components/ui/Button";
import type { CatalogKind } from "@/features/explore/catalog";
import { useFavorites } from "./FavoritesProvider";
import styles from "./favorites.module.css";

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg className={styles.heart} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.6l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Saves or removes a destination or tourist spot from the user's favorites.
 * Renders nothing for visitors or outside a FavoritesProvider.
 */
export function FavoriteButton({ kind, id, name }: { kind: CatalogKind; id: string; name: string }) {
  const favorites = useFavorites();
  if (!favorites) return null;

  const saved = favorites.isSaved(kind, id);
  const error = favorites.errorFor(kind, id);

  return (
    <span className={styles.favorite}>
      <Button
        variant="text"
        loading={favorites.isPending(kind, id)}
        aria-label={saved ? `Remover ${name} dos favoritos` : `Salvar ${name} nos favoritos`}
        onClick={() => void favorites.toggle(kind, id, name)}
      >
        <HeartIcon filled={saved} /> {saved ? "Favorito" : "Favoritar"}
      </Button>
      {error && <span role="alert" className={styles.error}>{error}</span>}
    </span>
  );
}
