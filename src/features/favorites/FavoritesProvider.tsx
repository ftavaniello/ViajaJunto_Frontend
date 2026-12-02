"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CatalogKind } from "@/features/explore/catalog";
import { getFavoriteIds, setFavorite } from "./actions";
import styles from "./favorites.module.css";

type SavedIds = Record<CatalogKind, ReadonlySet<string>>;

type FavoritesContextValue = {
  isSaved: (kind: CatalogKind, id: string) => boolean;
  isPending: (kind: CatalogKind, id: string) => boolean;
  errorFor: (kind: CatalogKind, id: string) => string | undefined;
  toggle: (kind: CatalogKind, id: string, name: string) => Promise<void>;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

const keyOf = (kind: CatalogKind, id: string) => `${kind}:${id}`;

function withoutKey(errors: Readonly<Record<string, string>>, key: string) {
  const copy = { ...errors };
  delete copy[key];
  return copy;
}

function toSavedIds(ids: { destinationIds: string[]; touristSpotIds: string[] }): SavedIds {
  return { destinations: new Set(ids.destinationIds), "tourist-spots": new Set(ids.touristSpotIds) };
}

/**
 * Loads the user's favorite ids once (`GET /favorites/ids`) and lets every
 * FavoriteButton inside it read and change them. For visitors, while loading
 * and when the ids cannot be loaded, the buttons stay hidden.
 */
export function FavoritesProvider({ children, onChange }: {
  children: ReactNode;
  /** Called after a favorite is saved or removed in the backend. */
  onChange?: (kind: CatalogKind, id: string, saved: boolean) => void;
}) {
  const [saved, setSaved] = useState<SavedIds | null>(null);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    let active = true;
    getFavoriteIds()
      .then((result) => {
        if (active && result.data) setSaved(toSavedIds(result.data));
      })
      // Without the ids the buttons stay hidden; the rest of the page still works.
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const toggle = useCallback(async (kind: CatalogKind, id: string, name: string) => {
    if (!saved) return;
    const key = keyOf(kind, id);
    const next = !saved[kind].has(id);

    setPending((current) => new Set(current).add(key));
    setErrors((current) => withoutKey(current, key));
    setAnnouncement("");

    let error: string | undefined;
    try {
      error = (await setFavorite(kind, id, next)).error;
    } catch {
      error = "Não foi possível atualizar os favoritos. Tente novamente.";
    }

    setPending((current) => {
      const copy = new Set(current);
      copy.delete(key);
      return copy;
    });
    if (error) {
      setErrors((current) => ({ ...current, [key]: error }));
      return;
    }
    setSaved((current) => {
      if (!current) return current;
      const ids = new Set(current[kind]);
      if (next) ids.add(id);
      else ids.delete(id);
      return { ...current, [kind]: ids };
    });
    setAnnouncement(next ? `${name} foi salvo nos favoritos.` : `${name} foi removido dos favoritos.`);
    onChange?.(kind, id, next);
  }, [saved, onChange]);

  const value = useMemo<FavoritesContextValue | null>(() => saved && {
    isSaved: (kind, id) => saved[kind].has(id),
    isPending: (kind, id) => pending.has(keyOf(kind, id)),
    errorFor: (kind, id) => errors[keyOf(kind, id)],
    toggle,
  }, [saved, pending, errors, toggle]);

  return (
    <FavoritesContext.Provider value={value}>
      {children}
      <p role="status" className={styles.srOnly}>{announcement}</p>
    </FavoritesContext.Provider>
  );
}

/** The favorites of the signed-in user, or null when they cannot be shown (visitor, loading, outside a provider). */
export function useFavorites(): FavoritesContextValue | null {
  return useContext(FavoritesContext);
}
