"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardGrid } from "@/components/ui/Card";
import styles from "./page.module.css";

/** Illustrative image for this isolated demo; not a photo from the API. */
function ExampleLandscape() {
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label="Ilustração de paisagem com montanhas">
      <rect width="320" height="180" fill="#cfe3f7" />
      <circle cx="250" cy="48" r="22" fill="#ffda6a" />
      <path d="M0 150 90 60l60 60 40-35 130 95H0Z" fill="#1759a7" />
      <path d="M0 180V140l70-30 80 40 70-25 100 30v25Z" fill="#104581" />
    </svg>
  );
}

export default function CardsPage() {
  const [message, setMessage] = useState("");

  return (
    <div className={styles.page}>
      <header>
        <p className={styles.eyebrow}>ViajaJunto · Componentes</p>
        <h1>Cards</h1>
        <p>
          Base visual para cards de viagem, destino e ponto turístico. Os exemplos são ilustrativos e
          não representam dados da API.
        </p>
      </header>

      <section className={styles.section} aria-labelledby="usos">
        <h2 id="usos">Diferentes usos</h2>
        <CardGrid aria-label="Exemplos de cards">
          <Card
            title="Destino de exemplo"
            eyebrow="País de exemplo"
            media={<ExampleLandscape />}
            href="#usos"
          >
            <p>Card de destino com imagem. O card inteiro é clicável.</p>
          </Card>

          <Card
            title="Viagem de exemplo"
            eyebrow="Planejada"
            href="#usos"
            footer={
              <>
                <span className={styles.meta}>Você é criador</span>
                <Button variant="text" onClick={() => setMessage("Ação secundária acionada.")}>
                  Ação secundária
                </Button>
              </>
            }
          >
            <p>Card de viagem sem imagem, com rodapé e uma ação própria.</p>
          </Card>

          <Card title="Card informativo" eyebrow="Sem link">
            <p>Card apenas de leitura, sem imagem e sem interação.</p>
          </Card>
        </CardGrid>
        <p className={styles.feedback} role="status">
          {message}
        </p>
      </section>

      <section className={styles.section} aria-labelledby="teclado">
        <h2 id="teclado">Teclado</h2>
        <p>
          Use Tab para percorrer os cards: o foco destaca o card inteiro e Enter abre o link. Em cards
          com ações no rodapé, o próximo Tab alcança a ação.
        </p>
      </section>
    </div>
  );
}
