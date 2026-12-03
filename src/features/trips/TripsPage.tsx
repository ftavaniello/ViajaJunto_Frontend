"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardGrid } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import { createTrip, joinTrip, listTrips } from "./actions";
import { TripColorPicker, tripColorClass } from "./TripColor";
import { TripStatusBadge } from "./TripStatusBadge";
import { roleLabels, statusLabels, type TripColor, type TripPage, type TripStatus } from "./types";
import styles from "./trips.module.css";

type ListResult = { key: string; data?: TripPage; error?: string };
type DialogKind = "create" | "join" | null;

function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

export function TripsPage() {
  const [status, setStatus] = useState<TripStatus | "">("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<ListResult | null>(null);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [color, setColor] = useState<TripColor | null>(null);
  const [code, setCode] = useState("");
  const key = JSON.stringify([status, page, revision]);
  const current = result?.key === key ? result : null;

  useEffect(() => {
    let active = true;
    listTrips(status, page).then((response) => {
      if (active) setResult({ key, ...response });
    }).catch(() => {
      if (active) setResult({ key, error: "Não foi possível conectar. Tente novamente." });
    });
    return () => { active = false; };
  }, [status, page, key]);

  function openDialog(kind: DialogKind) {
    setFormError("");
    setDialog(kind);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFormError("");
    let response;
    try {
      response = dialog === "create"
        ? await createTrip({ name, description, startDate, endDate, color })
        : await joinTrip(code);
    } catch {
      setBusy(false);
      setFormError("Não foi possível conectar. Tente novamente.");
      return;
    }
    setBusy(false);
    if (response.error) { setFormError(response.error); return; }
    setNotice(dialog === "create" ? "Viagem criada com sucesso." : "Você entrou na viagem com sucesso.");
    setDialog(null);
    setName(""); setDescription(""); setStartDate(""); setEndDate(""); setColor(null); setCode("");
    setStatus(""); setPage(1); setRevision((value) => value + 1);
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div><h1>Minhas viagens</h1><p>Organize suas viagens e acompanhe os planos do grupo.</p></div>
        <div className={styles.actions}>
          <Button variant="text" onClick={() => openDialog("create")}><span className={styles.actionLabel}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>Criar viagem</span></Button>
          <Button variant="text" onClick={() => openDialog("join")}><span className={styles.actionLabel}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="15" r="4" /><path d="m11 12 7-7 2 2-2 2 2 2-2 2-2-2-2 2" /></svg>Entrar com código</span></Button>
        </div>
      </header>

      <div className={styles.filter} role="group" aria-label="Filtrar viagens por status">
        {([{ value: "", label: "Todas" }, ...Object.entries(statusLabels).map(([value, label]) => ({ value, label }))]).map((option) => (
          <button key={option.value} type="button" className={styles.filterButton} aria-pressed={status === option.value} onClick={() => { setStatus(option.value as TripStatus | ""); setPage(1); }}>
            {option.label}
          </button>
        ))}
      </div>
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      {!current && <LoadingState message="Carregando suas viagens..." />}
      {current?.error && <ErrorState title="Não foi possível carregar suas viagens" description={current.error} action={<Button variant="text" onClick={() => setRevision((value) => value + 1)}>Tentar novamente</Button>} />}
      {current?.data && current.data.data.length === 0 && <EmptyState title={status ? "Nenhuma viagem neste status" : "Você ainda não tem viagens"} description={status ? "Escolha outro filtro para ver suas viagens." : "Crie uma viagem ou entre em uma usando um código de convite."} />}
      {current?.data && current.data.data.length > 0 && <>
        <CardGrid aria-label="Minhas viagens">
          {current.data.data.map((trip) => <Card key={trip.id} className={trip.color ? [styles.tagged, tripColorClass(trip.color)].join(" ") : undefined} href={`/minhas-viagens/${encodeURIComponent(trip.id)}`} title={trip.name} eyebrow={<TripStatusBadge status={trip.status} />} footer={<span>{roleLabels[trip.role]}</span>}>
            {trip.description && <p>{trip.description}</p>}
            <p>{trip.startDate && trip.endDate ? `${formatDate(trip.startDate)} a ${formatDate(trip.endDate)}` : trip.startDate ? `A partir de ${formatDate(trip.startDate)}` : trip.endDate ? `Até ${formatDate(trip.endDate)}` : "Datas ainda não definidas"}</p>
          </Card>)}
        </CardGrid>
        {current.data.meta.totalPages > 1 && <div className={styles.pagination}>
          <Button variant="secondary" disabled={!current.data.meta.hasPrevious} onClick={() => setPage((value) => value - 1)}>Anterior</Button>
          <span>Página {page} de {current.data.meta.totalPages}</span>
          <Button variant="secondary" disabled={!current.data.meta.hasNext} onClick={() => setPage((value) => value + 1)}>Próxima</Button>
        </div>}
      </>}

      <Dialog open={dialog !== null} title={dialog === "join" ? "Entrar com código" : "Criar viagem"} onClose={() => { if (!busy) setDialog(null); }} dismissible={!busy}
        actions={<><Button variant="secondary" disabled={busy} onClick={() => setDialog(null)}>Cancelar</Button><Button type="submit" form="trip-form" loading={busy}>{dialog === "join" ? "Entrar na viagem" : "Criar viagem"}</Button></>}>
        <form id="trip-form" onSubmit={submit} className={styles.form}>
          {dialog === "join" ? <FormField label="Código de convite" value={code} onChange={(event) => setCode(event.target.value)} maxLength={8} required autoComplete="off" helpText="Peça o código à pessoa que criou a viagem." /> : <>
            <FormField label="Nome da viagem" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={120} required />
            <FormField label="Descrição" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} />
            <div className={styles.dates}><FormField type="date" label="Data de início" value={startDate} onChange={(event) => setStartDate(event.target.value)} /><FormField type="date" label="Data de fim" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></div>
            <TripColorPicker value={color} onChange={setColor} disabled={busy} />
          </>}
          {formError && <p className={styles.formError} role="alert">{formError}</p>}
        </form>
      </Dialog>
    </main>
  );
}
