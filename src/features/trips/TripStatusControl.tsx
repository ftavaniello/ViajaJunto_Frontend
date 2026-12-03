"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { updateTripStatus } from "./actions";
import { statusLabels, type TripStatus } from "./types";
import styles from "./trip-status.module.css";

const options: TripStatus[] = ["PLANNING", "CONFIRMED", "COMPLETED"];

export function TripStatusControl({ tripId, status }: { tripId: string; status: TripStatus }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<TripStatus>(status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function show() { setSelected(status); setError(""); setNotice(""); setOpen(true); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (selected === status) { setOpen(false); return; }
    setBusy(true); setError("");
    try {
      const result = await updateTripStatus(tripId, selected);
      if (result.error) setError(result.error);
      else { setOpen(false); setNotice("Status atualizado."); router.refresh(); }
    } catch { setError("Não foi possível atualizar o status. Tente novamente."); }
    finally { setBusy(false); }
  }

  return <>
    <Button variant="text" onClick={show}>Alterar status</Button>
    {notice && <span role="status" className={styles.notice}>{notice}</span>}
    <Dialog open={open} title="Alterar status da viagem" dismissible={!busy} onClose={() => { if (!busy) setOpen(false); }} actions={<><Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" form="trip-status-form" loading={busy}>Salvar</Button></>}>
      <form id="trip-status-form" onSubmit={submit}>
        <fieldset className={styles.options}><legend>Selecione o status</legend>{options.map((option) => <label key={option}><input type="radio" name="trip-status" value={option} checked={selected === option} onChange={() => setSelected(option)} /> {statusLabels[option]}</label>)}</fieldset>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </form>
    </Dialog>
  </>;
}
