"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { CardGrid } from "@/components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/Feedback";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import { AddToTripButton } from "@/features/trips/AddToTripButton";
import { CatalogCard } from "./CatalogCard";
import { ReviewActions } from "./ReviewActions";
import {
  categoryLabels,
  formatPlace,
  formatRating,
  formatReviewDate,
  LATEST_REVIEWS_LIMIT,
  reviewCountLabel,
  type CatalogDetailData,
  type CatalogKind,
  type CatalogPage,
  type CatalogReview,
} from "./catalog";
import styles from "./explore.module.css";

// Leaflet uses `window`, so the map only loads in the browser.
const LocationMap = dynamic(() => import("./LocationMap"), {
  ssr: false,
  loading: () => (
    <div className={styles.mapPlaceholder}>
      <LoadingState message="Carregando mapa..." />
    </div>
  ),
});

/** Destinations are cities or regions; tourist spots need a closer view. */
const MAP_ZOOM: Record<CatalogKind, number> = { destinations: 12, "tourist-spots": 16 };

const isWebUrl = (url: string | null): url is string => !!url && /^https?:\/\//i.test(url);

export function CatalogDetail({ id, kind }: { id: string; kind: CatalogKind }) {
  const [detail, setDetail] = useState<CatalogDetailData | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [ownReviewId, setOwnReviewId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<CatalogDetailData>(`/${kind}/${encodeURIComponent(id)}/details`, { signal: controller.signal })
      .then((result) => {
        setDetail(result);
        setError(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [id, kind, attempt]);

  return (
    <div className={styles.page}>
      <Link href="/explorar" className={styles.detailBack}>
        ← Voltar para explorar
      </Link>
      {error ? (
        <ErrorState
          title="Não foi possível carregar este lugar"
          action={<Button variant="text" onClick={() => setAttempt((value) => value + 1)}>Tentar novamente</Button>}
        />
      ) : !detail ? (
        <LoadingState message="Carregando lugar..." />
      ) : (
        <>
          <DetailHeader detail={detail} kind={kind} />
          {isWebUrl(detail.photoUrl) && (
            <Image className={styles.detailImage} src={detail.photoUrl} alt="" width={1100} height={600} unoptimized />
          )}
          {detail.description && (
            <section className={styles.section} aria-labelledby="sobre">
              <h2 id="sobre">Sobre</h2>
              <p>{detail.description}</p>
            </section>
          )}
          <LocationSection detail={detail} kind={kind} />
          {kind === "destinations" && <RelatedSpots destinationId={id} />}
          <ReviewsSection reviews={detail.latestReviews ?? []} total={detail.reviewCount} kind={kind} placeId={id} onChanged={() => setAttempt((value) => value + 1)} ownReviewId={ownReviewId} onOwnReviewChange={setOwnReviewId} />
        </>
      )}
    </div>
  );
}

function DetailHeader({ detail, kind }: { detail: CatalogDetailData; kind: CatalogKind }) {
  const category = detail.category ? categoryLabels[detail.category] : undefined;
  const place = kind === "destinations" ? detail.country : formatPlace([detail.city, detail.state, detail.country]);

  return (
    <header className={styles.detail}>
      <p className={styles.sectionLabel}>{kind === "destinations" ? "Destino" : "Ponto turístico"}</p>
      <h1>{detail.name}</h1>
      <p className={styles.detailLocation}>{place}</p>
      <div className={styles.detailMeta}>
        {category && <span className={styles.chip}>{category}</span>}
        {detail.averageRating != null && detail.reviewCount > 0 ? (
          <span
            className={styles.rating}
            aria-label={`Nota ${formatRating(detail.averageRating)} de 5; ${reviewCountLabel(detail.reviewCount)}`}
          >
            <span aria-hidden="true">★</span> {formatRating(detail.averageRating)}{" "}
            <span className={styles.ratingCount}>· {reviewCountLabel(detail.reviewCount)}</span>
          </span>
        ) : (
          <span className={styles.ratingCount}>Ainda sem avaliações</span>
        )}
        <FavoriteButton kind={kind} id={detail.id} name={detail.name} />
        <AddToTripButton kind={kind} id={detail.id} name={detail.name} />
      </div>
    </header>
  );
}

function LocationSection({ detail, kind }: { detail: CatalogDetailData; kind: CatalogKind }) {
  const rows: Array<[string, React.ReactNode]> = [];

  if (kind === "tourist-spots") {
    if (detail.address) rows.push(["Endereço", detail.address]);
    const city = formatPlace([detail.city, detail.state]);
    if (city) rows.push(["Cidade", city]);
  }
  rows.push(["País", detail.country]);
  if (kind === "tourist-spots" && detail.destinationId) {
    rows.push(["Destino", <ParentDestination key="destino" id={detail.destinationId} />]);
  }

  return (
    <section className={styles.section} aria-labelledby="localizacao">
      <h2 id="localizacao">Localização</h2>
      {detail.latitude != null && detail.longitude != null && (
        <LocationMap latitude={detail.latitude} longitude={detail.longitude} name={detail.name} zoom={MAP_ZOOM[kind]} />
      )}
      <dl className={styles.facts}>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Name of the destination a tourist spot belongs to, linking to its page. */
function ParentDestination({ id }: { id: string }) {
  const [name, setName] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<{ name: string }>(`/destinations/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((destination) => setName(destination.name))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [id]);

  if (failed) return <>Não foi possível carregar o destino.</>;
  if (!name) return <>Carregando...</>;
  return <Link href={`/explorar/destinos/${id}`}>{name}</Link>;
}

function RelatedSpots({ destinationId }: { destinationId: string }) {
  const [spots, setSpots] = useState<CatalogPage | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ destinationId, page: String(page), limit: "9" });
    api
      .get<CatalogPage>(`/tourist-spots?${params}`, { signal: controller.signal })
      .then((result) => {
        setSpots(result);
        setError(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [destinationId, page, attempt]);

  let content: React.ReactNode;
  if (error) {
    content = (
      <ErrorState
        title="Não foi possível carregar os pontos turísticos"
        action={<Button variant="text" onClick={() => setAttempt((value) => value + 1)}>Tentar novamente</Button>}
      />
    );
  } else if (!spots) {
    content = <LoadingState message="Carregando pontos turísticos..." />;
  } else if (spots.data.length === 0) {
    content = (
      <EmptyState
        title="Nenhum ponto turístico encontrado"
        description="Quando houver pontos turísticos cadastrados para este destino, eles aparecerão aqui."
      />
    );
  } else {
    content = (
      <>
        <CardGrid aria-label="Pontos turísticos do destino">
          {spots.data.map((item) => (
            <CatalogCard key={item.id} item={item} kind="tourist-spots" />
          ))}
        </CardGrid>
        {spots.meta.totalPages > 1 && (
          <div className={styles.pagination}>
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              Anterior
            </Button>
            <span>Página {page} de {spots.meta.totalPages}</span>
            <Button variant="secondary" disabled={page >= spots.meta.totalPages} onClick={() => setPage((value) => value + 1)}>
              Próxima
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <section className={styles.section} aria-labelledby="pontos">
      <div className={styles.sectionHeading}>
        <h2 id="pontos">Pontos turísticos</h2>
        {spots && spots.meta.total > 0 && (
          <p className={styles.count}>
            {spots.meta.total} {spots.meta.total === 1 ? "resultado" : "resultados"}
          </p>
        )}
      </div>
      {content}
    </section>
  );
}

function ReviewsSection({ reviews, total, kind, placeId, onChanged, ownReviewId, onOwnReviewChange }: { reviews: CatalogReview[]; total: number; kind: CatalogKind; placeId: string; onChanged: () => void; ownReviewId: string | null; onOwnReviewChange: (id: string | null) => void }) {
  const otherReviews = reviews.filter((review) => review.id !== ownReviewId);
  return (
    <section className={styles.section} aria-labelledby="avaliacoes">
      <h2 id="avaliacoes">Avaliações</h2>
      <ReviewActions kind={kind} placeId={placeId} onChanged={onChanged} onOwnReviewChange={onOwnReviewChange} />
      {reviews.length === 0 ? (
        <EmptyState title="Nenhuma avaliação ainda" description="As avaliações deste lugar aparecerão aqui." />
      ) : (
        <>
          {total > reviews.length && (
            <p className={styles.count}>
              Mostrando as {Math.min(reviews.length, LATEST_REVIEWS_LIMIT)} avaliações mais recentes de {total}.
            </p>
          )}
          <ul className={styles.reviews}>
            {otherReviews.map((review) => (
              <li key={review.id}>
                <article className={styles.review}>
                  <header className={styles.reviewHeader}>
                    <strong>{review.authorName}</strong>
                    <span className={styles.rating} aria-label={`Nota ${review.rating} de 5`}>
                      <span aria-hidden="true">★</span> {review.rating}/5
                    </span>
                  </header>
                  {review.comment && <p>{review.comment}</p>}
                  <time className={styles.reviewDate} dateTime={review.createdAt}>
                    {formatReviewDate(review.createdAt)}
                  </time>
                </article>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
