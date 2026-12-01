"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { CardGrid } from "@/components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/Feedback";
import { CatalogCard } from "./CatalogCard";
import type { CatalogItem, CatalogKind, CatalogPage } from "./catalog";
import styles from "./explore.module.css";

type Detail = CatalogItem & { latestReviews: { id: string; rating: number; comment: string | null; authorName: string; createdAt: string }[] };

export function CatalogDetail({ id, kind }: { id: string; kind: CatalogKind }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [spots, setSpots] = useState<CatalogPage | null>(null);
  const [error, setError] = useState(false);
  const [spotsError, setSpotsError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [spotsAttempt, setSpotsAttempt] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    api.get<Detail>(`/api/${kind}/${encodeURIComponent(id)}/details`, { signal: controller.signal })
      .then((result) => { setDetail(result); setError(false); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [id, kind, attempt]);

  useEffect(() => {
    if (kind !== "destinations") return;
    const controller = new AbortController();
    const params = new URLSearchParams({ destinationId: id, page: String(page), limit: "9" });
    api.get<CatalogPage>(`/api/tourist-spots?${params}`, { signal: controller.signal })
      .then((result) => { setSpots(result); setSpotsError(false); })
      .catch(() => { if (!controller.signal.aborted) setSpotsError(true); });
    return () => controller.abort();
  }, [id, kind, page, spotsAttempt]);

  return (
    <main className={styles.page}>
      <Link href="/explorar" className={styles.detailBack}>← Voltar para explorar</Link>
      {error ? <ErrorState title="Não foi possível carregar este lugar" action={<Button variant="text" onClick={() => setAttempt((value) => value + 1)}>Tentar novamente</Button>} /> : !detail ? <LoadingState message="Carregando lugar..." /> : (
        <>
          <header className={styles.detail}>
            <p className={styles.sectionLabel}>{kind === "destinations" ? "Destino" : "Ponto turístico"}</p>
            <h1>{detail.name}</h1>
            <p>{[detail.city, detail.country].filter(Boolean).join(", ")}</p>
            {detail.averageRating != null && <p>★ {detail.averageRating.toFixed(1)} · {detail.reviewCount} {detail.reviewCount === 1 ? "avaliação" : "avaliações"}</p>}
          </header>
          {detail.photoUrl && /^https?:\/\//i.test(detail.photoUrl) && <Image className={styles.detailImage} src={detail.photoUrl} alt="" width={1100} height={600} unoptimized />}
          {detail.description && <section className={styles.section}><h2>Sobre</h2><p>{detail.description}</p></section>}
          {kind === "destinations" && <section className={styles.section}>
            <h2>Pontos turísticos</h2>
            {spotsError ? <ErrorState title="Não foi possível carregar os pontos turísticos" action={<Button variant="text" onClick={() => setSpotsAttempt((value) => value + 1)}>Tentar novamente</Button>} /> : !spots ? <LoadingState message="Carregando pontos turísticos..." /> : spots.data.length === 0 ? <EmptyState title="Nenhum ponto turístico encontrado" description="Quando houver pontos turísticos cadastrados para este destino, eles aparecerão aqui." /> : <><CardGrid>{spots.data.map((item) => <CatalogCard key={item.id} item={item} kind="tourist-spots" />)}</CardGrid>{spots.meta.totalPages > 1 && <div className={styles.pagination}><Button variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Anterior</Button><span>Página {page} de {spots.meta.totalPages}</span><Button variant="secondary" disabled={page >= spots.meta.totalPages} onClick={() => setPage((value) => value + 1)}>Próxima</Button></div>}</>}
          </section>}
          {detail.latestReviews?.length > 0 && <section className={styles.section}><h2>Avaliações recentes</h2>{detail.latestReviews.map((review) => <article key={review.id}><strong>{review.authorName}</strong><p>★ {review.rating}/5</p>{review.comment && <p>{review.comment}</p>}</article>)}</section>}
        </>
      )}
    </main>
  );
}
