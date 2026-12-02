"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ROUTES } from "@/components/layout/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { UNEXPECTED_ERROR_MESSAGE } from "@/lib/auth/messages";
import { deleteAccount } from "./actions";
import styles from "./account.module.css";

/** Permanently deletes the account after a confirmation dialog. */
export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function openDialog() {
    setError("");
    setOpen(true);
  }

  function confirm() {
    setError("");
    startTransition(async () => {
      let result;
      try {
        result = await deleteAccount();
      } catch {
        setError(UNEXPECTED_ERROR_MESSAGE);
        return;
      }
      if (result.error) {
        setError(result.error);
        return;
      }
      // The session cookie is gone, so the home page renders the visitor header.
      router.replace(ROUTES.home);
    });
  }

  return (
    <section className={`${styles.section} ${styles.danger}`} aria-labelledby="excluir-conta">
      <h2 id="excluir-conta" className={styles.sectionTitle}>Excluir conta</h2>
      <p className={styles.sectionText}>
        A conta e as suas avaliações são apagadas para sempre. Os lugares que você sugeriu continuam nos catálogos.
      </p>
      <div>
        <Button variant="secondary" className={styles.dangerButton} onClick={openDialog}>
          Excluir minha conta
        </Button>
      </div>

      <Dialog
        open={open}
        title="Excluir sua conta?"
        onClose={() => { if (!pending) setOpen(false); }}
        dismissible={!pending}
        actions={
          <>
            <Button variant="secondary" disabled={pending} onClick={() => setOpen(false)}>Cancelar</Button>
            <Button className={styles.dangerSolid} loading={pending} onClick={confirm}>Excluir conta</Button>
          </>
        }
      >
        <p className={styles.dialogText}>
          Esta ação não pode ser desfeita. Você sairá da conta em todos os dispositivos.
        </p>
        {error && <p className={styles.formError} role="alert">{error}</p>}
      </Dialog>
    </section>
  );
}
