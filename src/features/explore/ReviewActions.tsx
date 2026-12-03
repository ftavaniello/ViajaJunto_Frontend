"use client";

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import type { CatalogKind } from "./catalog";
import { deleteReview, getOwnReview, saveReview, type OwnReview } from "./review-actions";
import styles from "./reviews.module.css";

export function ReviewActions({ kind, placeId, onChanged, onOwnReviewChange }: { kind: CatalogKind; placeId: string; onChanged: () => void; onOwnReviewChange?: (id: string | null) => void }) {
  const [account, setAccount] = useState<{ signedIn: boolean; review: OwnReview | null } | null>(null);
  const [loadingError, setLoadingError] = useState("");
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState<"form" | "delete" | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const formId = useId();
  const commentId = useId();

  useEffect(() => {
    let active = true;
    getOwnReview(kind, placeId).then((result) => {
      if (!active) return;
      if (result.data) { setAccount(result.data); onOwnReviewChange?.(result.data.review?.id ?? null); setLoadingError(""); }
      else setLoadingError(result.error ?? "Não foi possível carregar sua avaliação.");
    }).catch(() => { if (active) setLoadingError("Não foi possível carregar sua avaliação. Tente novamente."); });
    return () => { active = false; };
  }, [kind, placeId, revision, onOwnReviewChange]);

  function openForm() {
    setRating(account?.review?.rating ?? 0);
    setComment(account?.review?.comment ?? "");
    setError(""); setNotice(""); setDialog("form");
  }
  function refresh(message: string) {
    setDialog(null); setAccount(null); setNotice(message); setRevision((value) => value + 1); onChanged();
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!rating) { setError("Escolha uma nota de 1 a 5."); return; }
    setBusy(true); setError("");
    try {
      const result = await saveReview(kind, placeId, rating, comment, account?.review?.id);
      if (result.error) setError(result.error);
      else refresh(account?.review ? "Avaliação atualizada." : "Avaliação publicada.");
    } catch { setError("Não foi possível salvar sua avaliação. Tente novamente."); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!account?.review || busy) return;
    setBusy(true); setError("");
    try {
      const result = await deleteReview(kind, account.review.id);
      if (result.error) setError(result.error);
      else refresh("Avaliação excluída.");
    } catch { setError("Não foi possível excluir sua avaliação. Tente novamente."); }
    finally { setBusy(false); }
  }

  return <div className={styles.actions}>
    {notice && <p role="status">{notice}</p>}
    {loadingError ? <p role="alert">{loadingError} <Button variant="text" onClick={() => { setLoadingError(""); setRevision((value) => value + 1); }}>Tentar novamente</Button></p>
      : !account ? <p>Carregando suas opções de avaliação...</p>
      : !account.signedIn ? <p><Link href="/entrar">Entre na sua conta</Link> para avaliar este lugar.</p>
      : account.review ? <div className={styles.ownReview}>
          <div className={styles.reviewHeader}><strong>Sua avaliação</strong><span aria-label={`Nota ${account.review.rating} de 5`}><span aria-hidden="true">★</span> {account.review.rating}/5</span></div>
          {account.review.comment && <p className={styles.comment}>{account.review.comment}</p>}
          <div className={styles.reviewActions}><Button variant="text" className={styles.reviewAction} onClick={openForm}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg>Editar</Button><Button variant="text" className={styles.reviewAction} onClick={() => { setError(""); setNotice(""); setDialog("delete"); }}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" /></svg>Excluir</Button></div>
        </div>
      : <><Button variant="text" onClick={openForm}>+ Avaliar este lugar</Button>{kind === "destinations" && <p className={styles.hint}>Disponível para quem participou de uma viagem concluída a este destino.</p>}</>}
    <Dialog open={dialog === "form"} title={account?.review ? "Editar avaliação" : "Avaliar este lugar"} dismissible={!busy} onClose={() => setDialog(null)} actions={<><Button variant="secondary" disabled={busy} onClick={() => setDialog(null)}>Cancelar</Button><Button type="submit" form={formId} loading={busy}>Salvar avaliação</Button></>}>
      <form id={formId} onSubmit={submit} className={styles.form}>
        <fieldset className={styles.ratings}><legend>Nota</legend><div>{[1, 2, 3, 4, 5].map((value) => <label key={value}><input type="radio" name={formId} value={value} checked={rating === value} onChange={() => setRating(value)} /> {value} {value === 1 ? "estrela" : "estrelas"}</label>)}</div></fieldset>
        <div className={styles.field}><label htmlFor={commentId}>Comentário (opcional)</label><textarea id={commentId} rows={4} maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} /></div>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </form>
    </Dialog>
    <Dialog open={dialog === "delete"} title="Excluir avaliação" dismissible={!busy} onClose={() => setDialog(null)} actions={<><Button variant="secondary" disabled={busy} onClick={() => setDialog(null)}>Cancelar</Button><Button loading={busy} onClick={remove}>Excluir avaliação</Button></>}>
      <p>Deseja excluir sua avaliação? Essa ação não pode ser desfeita.</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </Dialog>
  </div>;
}
