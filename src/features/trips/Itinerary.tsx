"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import { getItinerary, listPlaces, removeItineraryItem, reorderStops, saveActivity, saveStop, type Activity, type Place, type Stop } from "./itinerary-actions";
import styles from "./itinerary.module.css";

type DialogState = { kind: "stop"; stop?: Stop } | { kind: "activity"; stop: Stop; activity?: Activity } | { kind: "remove"; id: string; item: "stop" | "activity"; name: string } | null;
type LoadResult = { key: string; data?: Stop[]; error?: string };
const statusLabels: Record<Activity["status"], string> = { PENDING: "Pendente", CONFIRMED: "Confirmada", COMPLETED: "Concluída" };
function day(value: string) { const [y, m, d] = value.slice(0, 10).split("-"); return `${d}/${m}/${y}`; }
function localDateTime(value: string | null) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function Itinerary({ tripId, currency, canEdit, startDate, endDate }: { tripId: string; currency: string; canEdit: boolean; startDate?: string | null; endDate?: string | null }) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [placeId, setPlaceId] = useState("");
  const [arrival, setArrival] = useState("");
  const [departure, setDeparture] = useState("");
  const [description, setDescription] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [duration, setDuration] = useState("");
  const [cost, setCost] = useState("");
  const [status, setStatus] = useState<Activity["status"]>("PENDING");
  const key = JSON.stringify([tripId, revision]);
  const current = result?.key === key ? result : null;

  useEffect(() => {
    let active = true;
    getItinerary(tripId).then((response) => { if (active) setResult({ key, ...response }); })
      .catch(() => { if (active) setResult({ key, error: "Não foi possível conectar. Tente novamente." }); });
    return () => { active = false; };
  }, [tripId, key]);

  async function loadPlaces(kind: "destinations" | "tourist-spots", destinationId?: string) {
    setPlacesLoading(true); setPlacesError(""); setPlaces([]);
    try {
      const response = await listPlaces(kind, destinationId);
      if (response.data) setPlaces(response.data);
      else setPlacesError(response.error);
    } catch { setPlacesError("Não foi possível carregar as opções."); }
    finally { setPlacesLoading(false); }
  }
  function openStop(stop?: Stop) {
    setError(""); setPlacesError(""); setPlaceId(stop?.destinationId ?? ""); setArrival(stop?.arrival?.slice(0, 10) ?? ""); setDeparture(stop?.departure?.slice(0, 10) ?? ""); setDescription(stop?.description ?? ""); setDialog({ kind: "stop", stop });
    if (!stop) void loadPlaces("destinations");
  }
  function openActivity(stop: Stop, activity?: Activity) {
    setError(""); setPlacesError(""); setPlaceId(activity?.touristSpotId ?? ""); setDateTime(localDateTime(activity?.dateTime ?? null)); setDuration(activity?.durationMinutes?.toString() ?? ""); setCost(activity?.expectedCost?.toString() ?? ""); setStatus(activity?.status ?? "PENDING"); setDialog({ kind: "activity", stop, activity });
    if (!activity) void loadPlaces("tourist-spots", stop.destinationId);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || dialog.kind === "remove" || busy) return;
    const start = startDate?.slice(0, 10);
    const end = endDate?.slice(0, 10);
    if (dialog.kind === "stop" && [arrival, departure].some((value) => value && ((start && value < start) || (end && value > end)))) {
      const period = start && end ? `de ${day(start)} a ${day(end)}` : start ? `a partir de ${day(start)}` : `até ${day(end!)}`;
      setError(`As datas do destino devem estar dentro do período da viagem: ${period}.`);
      return;
    }
    setBusy(true); setError(""); setNotice("");
    try {
      const response = dialog.kind === "stop"
        ? await saveStop({ id: dialog.stop?.id, tripId, destinationId: placeId, arrival, departure, description })
        : await saveActivity({ id: dialog.activity?.id, stopId: dialog.stop.id, touristSpotId: placeId, dateTime: dateTime ? new Date(dateTime).toISOString() : "", duration, cost, status });
      if (response.error) setError(response.error);
      else { setDialog(null); setRevision((value) => value + 1); setNotice("Roteiro atualizado."); }
    } catch { setError("Não foi possível salvar. Tente novamente."); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!dialog || dialog.kind !== "remove") return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await removeItineraryItem(dialog.item, dialog.id);
      if (response.error) setError(response.error);
      else { setDialog(null); setRevision((value) => value + 1); setNotice("Item removido do roteiro."); }
    } catch { setError("Não foi possível remover. Tente novamente."); }
    finally { setBusy(false); }
  }
  async function move(index: number, delta: number) {
    if (!current?.data || busy) return;
    const ids = current.data.map((stop) => stop.id);
    const next = index + delta;
    if (next < 0 || next >= ids.length) return;
    [ids[index], ids[next]] = [ids[next], ids[index]];
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await reorderStops(tripId, ids);
      if (response.error) setError(response.error);
      else { setRevision((value) => value + 1); setNotice("Ordem do roteiro atualizada."); }
    } catch { setError("Não foi possível alterar a ordem. Tente novamente."); }
    finally { setBusy(false); }
  }
  const editing = dialog?.kind === "stop" ? !!dialog.stop : dialog?.kind === "activity" ? !!dialog.activity : false;
  const title = dialog?.kind === "stop" ? (editing ? "Editar destino" : "Adicionar destino") : dialog?.kind === "activity" ? (editing ? "Editar atividade" : "Adicionar atividade") : "Remover do roteiro";

  return <div className={styles.root}>
    {canEdit && <Button variant="text" onClick={() => openStop()}>+ Adicionar destino</Button>}
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {error && !dialog && <p role="alert" className={styles.error}>{error}</p>}
    {!current && <LoadingState message="Carregando roteiro..." />}
    {current?.error && <ErrorState title="Não foi possível carregar o roteiro" description={current.error} action={<Button variant="text" onClick={() => setRevision((value) => value + 1)}>Tentar novamente</Button>} />}
    {current?.data?.length === 0 && <EmptyState title="Nenhum destino no roteiro" description={canEdit ? "Adicione um destino para começar o planejamento." : "Os destinos aparecerão aqui quando forem adicionados."} />}
    {current?.data && current.data.length > 0 && <ol className={styles.stops}>{current.data.map((stop, index) => <li key={stop.id} className={styles.stop}>
      <div className={styles.stopHeader}><span className={styles.stopNumber} aria-hidden="true">{index + 1}</span><div className={styles.stopInfo}><h3>{stop.name ?? "Nome do destino indisponível"}</h3>{(stop.arrival || stop.departure) && <p className={styles.dates}>{stop.arrival ? day(stop.arrival) : "Chegada não definida"} — {stop.departure ? day(stop.departure) : "Saída não definida"}</p>}{stop.description && <p>{stop.description}</p>}</div>
        {canEdit && <div className={styles.controls}>
          <Button variant="text" disabled={busy || index === 0} aria-label={`Mover ${stop.name ?? "destino"} para cima`} onClick={() => move(index, -1)}>↑</Button>
          <Button variant="text" disabled={busy || index === current.data!.length - 1} aria-label={`Mover ${stop.name ?? "destino"} para baixo`} onClick={() => move(index, 1)}>↓</Button>
          <Button variant="text" disabled={busy} onClick={() => openStop(stop)}>Editar</Button>
          <Button variant="text" disabled={busy} onClick={() => { setError(""); setDialog({ kind: "remove", id: stop.id, item: "stop", name: stop.name ?? "este destino" }); }}>Remover</Button>
        </div>}
      </div>
      <div className={styles.activities}><div className={styles.activityHeader}><h4>Atividades</h4>{canEdit && <Button variant="text" onClick={() => openActivity(stop)}>+ Adicionar atividade</Button>}</div>
        {stop.activitiesError ? <ErrorState title="Não foi possível carregar as atividades" action={<Button variant="text" onClick={() => setRevision((value) => value + 1)}>Tentar novamente</Button>} /> : stop.activities.length === 0 ? <p>Nenhuma atividade neste destino.</p> : <ul className={styles.activityList}>{stop.activities.map((activity) => <li key={activity.id} className={styles.activity}>
          <div className={styles.activityInfo}><div className={styles.activityTitle}><strong>{activity.name ?? "Nome do ponto turístico indisponível"}</strong><span className={styles.status} data-status={activity.status}>{statusLabels[activity.status]}</span></div><p>{activity.dateTime ? new Date(activity.dateTime).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "Data e horário não definidos"}</p>{(activity.durationMinutes != null || activity.expectedCost != null) && <div className={styles.details}>{activity.durationMinutes != null && <span>Duração: {activity.durationMinutes} min</span>}{activity.expectedCost != null && <span>Custo previsto por pessoa: {Number(activity.expectedCost).toLocaleString("pt-BR", { style: "currency", currency })}</span>}</div>}</div>
          {canEdit && <div className={styles.controls}><Button variant="text" onClick={() => openActivity(stop, activity)}>Editar</Button><Button variant="text" onClick={() => { setError(""); setDialog({ kind: "remove", id: activity.id, item: "activity", name: activity.name ?? "esta atividade" }); }}>Remover</Button></div>}
        </li>)}</ul>}
      </div>
    </li>)}</ol>}
    <Dialog open={dialog !== null} title={title} dismissible={!busy} onClose={() => { if (!busy) { setDialog(null); setError(""); } }}
      actions={<><Button variant="secondary" disabled={busy} onClick={() => { setDialog(null); setError(""); }}>Cancelar</Button>{dialog?.kind === "remove" ? <Button loading={busy} onClick={remove}>Remover</Button> : <Button type="submit" form="itinerary-form" loading={busy} disabled={placesLoading || !!placesError}>Salvar</Button>}</>}>
      {dialog?.kind === "remove" ? <p>Remover {dialog.name} do roteiro?{dialog.item === "stop" && " As atividades deste destino também serão removidas."}</p> : <form id="itinerary-form" className={styles.form} onSubmit={submit}>
        {!editing && <div className={styles.selectField}><label htmlFor="itinerary-place">{dialog?.kind === "stop" ? "Destino" : "Ponto turístico"}</label><select id="itinerary-place" value={placeId} onChange={(event) => setPlaceId(event.target.value)} required disabled={placesLoading || !!placesError}><option value="">{placesLoading ? "Carregando..." : "Selecione uma opção"}</option>{places.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}</select>{placesError && <p role="alert" className={styles.error}>{placesError} <Button variant="text" onClick={() => dialog?.kind === "stop" ? loadPlaces("destinations") : dialog?.kind === "activity" && loadPlaces("tourist-spots", dialog.stop.destinationId)}>Tentar novamente</Button></p>}{!placesLoading && !placesError && places.length === 0 && <p>Nenhuma opção cadastrada.</p>}</div>}
        {dialog?.kind === "stop" ? <><FormField label="Chegada" type="date" value={arrival} onChange={(event) => setArrival(event.target.value)} /><FormField label="Saída" type="date" value={departure} onChange={(event) => setDeparture(event.target.value)} /><FormField label="Observações" value={description} maxLength={2000} onChange={(event) => setDescription(event.target.value)} /></> : <><div className={styles.selectField}><label htmlFor="activity-time">Data e horário</label><input id="activity-time" type="datetime-local" value={dateTime} onChange={(event) => setDateTime(event.target.value)} /></div><div className={styles.selectField}><label htmlFor="activity-duration">Duração em minutos</label><input id="activity-duration" type="number" min="1" max="10080" value={duration} onChange={(event) => setDuration(event.target.value)} /></div><div className={styles.selectField}><label htmlFor="activity-cost">Custo previsto por pessoa</label><input id="activity-cost" type="number" min="0" step="0.01" value={cost} onChange={(event) => setCost(event.target.value)} /></div><div className={styles.selectField}><label htmlFor="activity-status">Status</label><select id="activity-status" value={status} onChange={(event) => setStatus(event.target.value as Activity["status"])}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div></>}
      </form>}
      {error && dialog && <p role="alert" className={styles.error}>{error}</p>}
    </Dialog>
  </div>;
}
