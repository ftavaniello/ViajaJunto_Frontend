"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import styles from "./page.module.css";

export default function BotoesPage() {
  const [message, setMessage] = useState("");

  return (
    <main className={styles.page}>
      <header>
        <p className={styles.eyebrow}>ViajaJunto · Componentes</p>
        <h1>Botões</h1>
        <p>Variações e estados dos botões compartilhados.</p>
      </header>

      <section className={styles.section} aria-labelledby="variations">
        <h2 id="variations">Variações</h2>
        <div className={styles.row}>
          <Button onClick={() => setMessage("Botão primário acionado.")}>
            Ação principal
          </Button>
          <Button variant="secondary" onClick={() => setMessage("Botão secundário acionado.")}>
            Ação secundária
          </Button>
          <Button variant="icon" aria-label="Adicionar" onClick={() => setMessage("Botão de ícone acionado.")}>
            <span aria-hidden="true">＋</span>
          </Button>
        </div>
        <p className={styles.feedback} role="status">{message}</p>
      </section>

      <section className={styles.section} aria-labelledby="states">
        <h2 id="states">Estados</h2>
        <div className={styles.row}>
          <Button disabled>Desabilitado</Button>
          <Button variant="secondary" disabled>Desabilitado</Button>
          <Button loading>Salvando</Button>
          <Button variant="icon" aria-label="Adicionar" loading>
            <span aria-hidden="true">＋</span>
          </Button>
        </div>
        <p>Use a tecla Tab para visualizar o foco nas ações disponíveis.</p>
      </section>
    </main>
  );
}
