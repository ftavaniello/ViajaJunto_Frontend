"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState, PageLoadingState } from "@/components/ui/Feedback";
import styles from "./page.module.css";

export default function FeedbackPage() {
  const [message, setMessage] = useState("");

  return (
    <div className={styles.page}>
      <header>
        <p className={styles.eyebrow}>ViajaJunto · Componentes</p>
        <h1>Estados de feedback</h1>
        <p>Exemplos isolados de carregamento, erro e conteúdo vazio.</p>
      </header>
      <section className={styles.section} aria-labelledby="loading-title">
        <h2 id="loading-title">Carregamento</h2>
        <LoadingState message="Carregando viagens..." />
      </section>
      <section className={styles.section} aria-labelledby="page-loading-title">
        <h2 id="page-loading-title">Carregamento de página</h2>
        <PageLoadingState message="Carregando suas viagens..." />
      </section>
      <section className={styles.section} aria-labelledby="error-title">
        <h2 id="error-title">Erro</h2>
        <ErrorState
          title="Não foi possível carregar as viagens"
          action={<Button variant="text" onClick={() => setMessage("Ação de recuperação acionada no exemplo.")}>Tentar novamente</Button>}
        />
        <p role="status">{message}</p>
      </section>
      <section className={styles.section} aria-labelledby="empty-title">
        <h2 id="empty-title">Conteúdo vazio</h2>
        <EmptyState title="Nenhuma viagem encontrada" description="Quando houver viagens, elas aparecerão aqui." />
      </section>
    </div>
  );
}
