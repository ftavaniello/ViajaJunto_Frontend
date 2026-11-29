"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import styles from "./page.module.css";

export default function DialogosPage() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>ViajaJunto · Componentes</p>
      <h1>Diálogo central</h1>
      <p>Exemplo isolado de confirmação, sem alterações em dados.</p>
      <Button onClick={() => { setMessage(""); setOpen(true); }}>
        Abrir diálogo
      </Button>
      <p role="status" className={styles.status}>{message}</p>

      <Dialog
        open={open}
        title="Confirmar ação"
        onClose={() => setOpen(false)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={() => { setOpen(false); setMessage("Ação confirmada no exemplo."); }}>Confirmar</Button>
          </>
        }
      >
        <p>Este diálogo demonstra uma confirmação. Você pode fechar pelo botão, por Cancelar ou pela tecla Esc.</p>
      </Dialog>
    </main>
  );
}
