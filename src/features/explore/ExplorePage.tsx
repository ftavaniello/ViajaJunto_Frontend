"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { CardGrid } from "@/components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import { isApiError } from "@/lib/api";
import { CatalogCard } from "./CatalogCard";
import { listCatalog, type CatalogKind, type CatalogPage } from "./catalog";
import styles from "./explore.module.css";

type Result = { key: string; data?: CatalogPage; error?: string };

function useCatalog(kind: CatalogKind, query: string, page: number, revision: number) {
  const key = JSON.stringify([kind, query, page, revision]);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    listCatalog(kind, query, page, controller.signal)
      .then((data) => setResult({ key, data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = isApiError(error)
          ? error.message
          : "Não foi possível carregar. Confira a configuração da API e tente novamente.";
        setResult({ key, error: message });
      });
    return () => controller.abort();
  }, [kind, query, page, key]);

  return result?.key === key ? result : null;
}

function CatalogSection({ kind, query, page, setPage }: {
  kind: CatalogKind; query: string; page: number; setPage: (page: number) => void;
}) {
  const [revision, setRevision] = useState(0);
  const result = useCatalog(kind, query, page, revision);
  const destinations = kind === "destinations";
  const title = destinations ? "Destinos" : "Pontos turísticos";

  return (
    <section className={styles.section} aria-labelledby={`${kind}-title`}>
      <div className={styles.sectionHeading}>
        <div><p className={styles.sectionLabel}>{destinations ? "PARA ONDE IR" : "O QUE CONHECER"}</p><h2 id={`${kind}-title`}>{title}</h2></div>
        {result?.data && result.data.meta.total > 0 && <p className={styles.count}>{result.data.meta.total} {result.data.meta.total === 1 ? "resultado" : "resultados"}</p>}
      </div>
      {!result && <LoadingState message={`Carregando ${title.toLowerCase()}...`} />}
      {result?.error && <ErrorState title={`Não foi possível carregar ${title.toLowerCase()}`} description={result.error} action={<Button variant="text" onClick={() => setRevision((value) => value + 1)}>Tentar novamente</Button>} />}
      {result?.data && result.data.data.length === 0 && <EmptyState title={query ? `Nenhum resultado em ${title.toLowerCase()}` : `Nenhum ${destinations ? "destino encontrado" : "ponto turístico encontrado"}`} description={query ? "Tente outra busca para encontrar lugares." : "Quando houver lugares cadastrados, eles aparecerão aqui."} />}
      {result?.data && result.data.data.length > 0 && <>
        <CardGrid aria-label={title}>{result.data.data.map((item) => <CatalogCard key={item.id} item={item} kind={kind} />)}</CardGrid>
        {result.data.meta.totalPages > 1 && <div className={styles.pagination} aria-label={`Páginas de ${title.toLowerCase()}`}>
          <Button variant="secondary" disabled={!result.data.meta.hasPrevious} onClick={() => setPage(page - 1)}>Anterior</Button>
          <span>Página {result.data.meta.page} de {result.data.meta.totalPages}</span>
          <Button variant="secondary" disabled={!result.data.meta.hasNext} onClick={() => setPage(page + 1)}>Próxima</Button>
        </div>}
      </>}
    </section>
  );
}

export function ExplorePage() {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [destinationPage, setDestinationPage] = useState(1);
  const [spotPage, setSpotPage] = useState(1);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(input.trim());
    setDestinationPage(1);
    setSpotPage(1);
  }

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <p className={styles.kicker}>EXPLORE COM CALMA</p>
        <h1>Encontre lugares para conhecer.</h1>
        <form className={styles.search} onSubmit={search} role="search">
          <FormField label="Buscar destinos e pontos turísticos" name="busca" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Buscar destinos e pontos turísticos" maxLength={100} />
          <Button type="submit" variant="text">Buscar</Button>
        </form>
        {query && <div className={styles.searchSummary} role="status"><span>Busca por <strong>“{query}”</strong></span><Button variant="text" onClick={() => { setInput(""); setQuery(""); setDestinationPage(1); setSpotPage(1); }}>Limpar busca</Button></div>}
      </header>
      <CatalogSection kind="destinations" query={query} page={destinationPage} setPage={setDestinationPage} />
      <CatalogSection kind="tourist-spots" query={query} page={spotPage} setPage={setSpotPage} />
    </div>
  );
}
