"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import type { CatalogKind } from "@/features/explore/catalog";
import { useFavorites } from "@/features/favorites/FavoritesProvider";
import { addToTrip, listEditableTrips, type TripOption } from "./add-to-trip-actions";
import styles from "./add-to-trip.module.css";

type Trips = { data?: TripOption[]; error?: string } | null;

function day(value: string) {
  const [y, m, d] = value.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function period(trip: TripOption) {
  if (!trip.startDate && !trip.endDate) return "Datas não definidas";
  return `${trip.startDate ? day(trip.startDate) : "?"} — ${trip.endDate ? day(trip.endDate) : "?"}`;
}

/**
 * Adds a destination or tourist spot to one of the user's trips without leaving
 * the explore pages. Like FavoriteButton, it is shown only to signed-in users
 * (inside a loaded FavoritesProvider).
 */
export function AddToTripButton({ kind, id, name }: { kind: CatalogKind; id: string; name: string }) {
  const signedIn = useFavorites() !== null;
  const [open, setOpen] = useState(false);
  const [trips, setTrips] = useState<Trips>(null);
  const [tripId, setTripId] = useState("");
  const [confirmDestination, setConfirmDestination] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ text: string; tripId: string } | null>(null);
  const formId = useId();

  if (!signedIn) return null;

  async function loadTrips() {
    setTrips(null);
    try {
      const result = await listEditableTrips();
      setTrips(result);
      if (result.data?.length === 1) setTripId(result.data[0].id);
    } catch {
      setTrips({ error: "Não foi possível conectar. Tente novamente." });
    }
  }

  function openDialog() {
    setTripId(""); setConfirmDestination(null); setError(""); setNotice(null); setOpen(true);
    void loadTrips();
  }

  function close() {
    if (busy) return;
    setOpen(false);
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!tripId) { setError("Escolha uma viagem."); return; }
    setBusy(true); setError("");
    try {
      const result = await addToTrip({ tripId, kind, placeId: id, includeDestination: confirmDestination !== null });
      if (result.error) { setError(result.error); return; }
      const outcome = result.data!;
      if (outcome.status === "needs-destination") { setConfirmDestination(outcome.destinationName); return; }
      const tripName = trips?.data?.find((trip) => trip.id === tripId)?.name ?? "sua viagem";
      setNotice({
        tripId,
        text: outcome.status === "already"
          ? `${name} já está no roteiro de ${tripName}.`
          : outcome.addedDestination && confirmDestination
            ? `${confirmDestination} e ${name} foram adicionados a ${tripName}.`
            : `${name} foi adicionado a ${tripName}.`,
      });
      setOpen(false);
    } catch {
      setError("Não foi possível conectar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  const noTrips = trips?.data?.length === 0;

  return (
    <span className={styles.root}>
      <Button variant="text" aria-label={`Adicionar ${name} a uma viagem`} onClick={openDialog}>
        <span aria-hidden="true">+</span> Adicionar à viagem
      </Button>
      <span role="status" className={styles.notice}>
        {notice && <>{notice.text} <Link href={`/minhas-viagens/${encodeURIComponent(notice.tripId)}`}>Ver viagem</Link></>}
      </span>

      <Dialog
        open={open}
        title={confirmDestination ? "Adicionar o destino também?" : `Adicionar ${name}`}
        dismissible={!busy}
        onClose={close}
        actions={
          <>
            <Button variant="secondary" disabled={busy} onClick={confirmDestination ? () => setConfirmDestination(null) : close}>
              {confirmDestination ? "Voltar" : "Cancelar"}
            </Button>
            {noTrips ? (
              <Link className={styles.primaryLink} href="/minhas-viagens">Ir para minhas viagens</Link>
            ) : (
              <Button type="submit" form={formId} loading={busy} disabled={!trips?.data}>
                {confirmDestination ? "Adicionar os dois" : "Adicionar"}
              </Button>
            )}
          </>
        }
      >
        {confirmDestination ? (
          <form id={formId} onSubmit={submit}>
            <p className={styles.text}>
              {name} fica em {confirmDestination}, que ainda não está no roteiro desta viagem. Para adicionar o passeio,
              {" "}{confirmDestination} também será adicionado ao roteiro.
            </p>
          </form>
        ) : trips === null ? (
          <p className={styles.text}>Carregando suas viagens...</p>
        ) : trips.error ? (
          <p role="alert" className={styles.error}>
            {trips.error} <Button variant="text" onClick={() => void loadTrips()}>Tentar novamente</Button>
          </p>
        ) : noTrips ? (
          <p className={styles.text}>
            Você não tem viagens em andamento que possa editar. Crie uma viagem ou peça permissão de edição a quem criou.
          </p>
        ) : (
          <form id={formId} onSubmit={submit}>
            <fieldset className={styles.trips}>
              <legend className={styles.legend}>Escolha a viagem</legend>
              {trips.data!.map((trip) => (
                <label key={trip.id} className={styles.trip}>
                  <input type="radio" name="trip" value={trip.id} checked={tripId === trip.id} onChange={() => setTripId(trip.id)} />
                  <span>
                    <strong>{trip.name}</strong>
                    <span className={styles.period}>{period(trip)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          </form>
        )}
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </Dialog>
    </span>
  );
}
