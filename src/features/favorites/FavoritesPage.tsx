"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ROUTES } from "@/components/layout/navigation";
import { Button } from "@/components/ui/Button";
import { CardGrid } from "@/components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/Feedback";
import { CatalogCard } from "@/features/explore/CatalogCard";
import type { CatalogKind, CatalogPage } from "@/features/explore/catalog";
import { listFavorites } from "./actions";
import { FavoritesProvider } from "./FavoritesProvider";
import styles from "./favorites.module.css";

type LoadResult = { key: string; data?: CatalogPage; error?: string };

const SECTIONS: Record<CatalogKind, { title: string; label: string; empty: string }> = {
  destinations: {
    title: "Destinos",
    label: "PARA ONDE IR",
    empty: "Nenhum destino salvo",
  },
  "tourist-spots": {
    title: "Pontos turísticos",
    label: "O QUE CONHECER",
    empty: "Nenhum ponto turístico salvo",
  },
};

function useFavoritesPage(kind: CatalogKind, page: number, revision: number) {
  const key = JSON.stringify([kind, page, revision]);
  const [result, setResult] = useState<LoadResult | null>(null);

  useEffect(() => {
    let active = true;
    listFavorites(kind, page)
      .then((response) => {
        if (active) setResult({ key, ...response });
      })
      .catch(() => {
        if (active) setResult({ key, error: "Não foi possível carregar. Tente novamente." });
      });
    return () => {
      active = false;
    };
  }, [kind, page, key]);

  // The last result stays on screen while the next one loads, so removing a
  // favorite does not swap the cards for a loading message.
  return { result, fresh: result?.key === key };
}

function FavoritesSection({ kind, revision, onRetry }: { kind: CatalogKind; revision: number; onRetry: () => void }) {
  const [page, setPage] = useState(1);
  const { result, fresh } = useFavoritesPage(kind, page, revision);
  const { title, label, empty } = SECTIONS[kind];
  const data = result?.data;

  // Removing the last favorite of a page leaves it empty: show the previous one.
  if (fresh && data && data.data.length === 0 && page > 1) setPage(page - 1);

  return (
    <section className={styles.section} aria-labelledby={`favoritos-${kind}`}>
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.sectionLabel}>{label}</p>
          <h2 id={`favoritos-${kind}`}>{title}</h2>
        </div>
        {data && data.meta.total > 0 && (
          <p className={styles.count}>{data.meta.total} {data.meta.total === 1 ? "salvo" : "salvos"}</p>
        )}
      </div>
      {(!result || (!fresh && !data)) && <LoadingState message={`Carregando ${title.toLowerCase()}...`} />}
      {fresh && result?.error && (
        <ErrorState
          title={`Não foi possível carregar ${title.toLowerCase()}`}
          description={result.error}
          action={<Button variant="text" onClick={onRetry}>Tentar novamente</Button>}
        />
      )}
      {fresh && data && data.data.length === 0 && page === 1 && (
        <EmptyState
          title={empty}
          description="Use o botão Favoritar no Explorar ou na página de um lugar para salvá-lo aqui."
          action={<Link className={styles.exploreLink} href={ROUTES.explore}>Ir para Explorar</Link>}
        />
      )}
      {data && data.data.length > 0 && (
        <>
          <CardGrid aria-label={title}>
            {data.data.map((item) => <CatalogCard key={item.id} item={item} kind={kind} />)}
          </CardGrid>
          {data.meta.totalPages > 1 && (
            <div className={styles.pagination} aria-label={`Páginas de ${title.toLowerCase()}`}>
              <Button variant="secondary" disabled={!fresh || !data.meta.hasPrevious} onClick={() => setPage(page - 1)}>Anterior</Button>
              <span>Página {data.meta.page} de {data.meta.totalPages}</span>
              <Button variant="secondary" disabled={!fresh || !data.meta.hasNext} onClick={() => setPage(page + 1)}>Próxima</Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** Favorites screen: the destinations and tourist spots the user saved. */
export function FavoritesPage() {
  const [revisions, setRevisions] = useState<Record<CatalogKind, number>>({ destinations: 0, "tourist-spots": 0 });
  const reload = useCallback((kind: CatalogKind) => {
    setRevisions((current) => ({ ...current, [kind]: current[kind] + 1 }));
  }, []);

  return (
    <FavoritesProvider onChange={reload}>
      <div className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.kicker}>SEUS LUGARES</p>
          <h1>Favoritos</h1>
          <p className={styles.description}>Destinos e pontos turísticos que você salvou para planejar suas próximas viagens.</p>
        </header>
        <FavoritesSection kind="destinations" revision={revisions.destinations} onRetry={() => reload("destinations")} />
        <FavoritesSection kind="tourist-spots" revision={revisions["tourist-spots"]} onRetry={() => reload("tourist-spots")} />
      </div>
    </FavoritesProvider>
  );
}
