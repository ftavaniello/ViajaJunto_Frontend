"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { updateTripColor } from "./actions";
import { TripColorPicker } from "./TripColor";
import type { TripColor } from "./types";
import styles from "./trip-status.module.css";

/** Lets the creator change or remove the colour tag of the trip. */
export function TripColorControl({ tripId, color }: { tripId: string; color: TripColor | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<TripColor | null>(color);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function show() { setSelected(color); setError(""); setOpen(true); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (selected === color) { setOpen(false); return; }
    setBusy(true); setError("");
    try {
      const result = await updateTripColor(tripId, selected);
      if (result.error) setError(result.error);
      else { setOpen(false); router.refresh(); }
    } catch { setError("Não foi possível atualizar a cor. Tente novamente."); }
    finally { setBusy(false); }
  }

  return <>
    <Button variant="text" onClick={show}>Alterar cor</Button>
    <Dialog open={open} title="Alterar cor da viagem" dismissible={!busy} onClose={() => { if (!busy) setOpen(false); }} actions={<><Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" form="trip-color-form" loading={busy}>Salvar</Button></>}>
      <form id="trip-color-form" onSubmit={submit}>
        <TripColorPicker value={selected} onChange={setSelected} disabled={busy} />
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </form>
    </Dialog>
  </>;
}
