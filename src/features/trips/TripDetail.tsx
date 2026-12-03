import Link from "next/link";
import { redirect } from "next/navigation";
import { ErrorState } from "@/components/ui/Feedback";
import { api, isApiError } from "@/lib/api";
import { getSessionToken } from "@/lib/auth/session";
import { roleLabels, type Trip } from "./types";
import { Participants } from "./Participants";
import { Itinerary } from "./Itinerary";
import { Budget } from "./Budget";
import { TripStatusControl } from "./TripStatusControl";
import { TripStatusBadge } from "./TripStatusBadge";
import { TripColorControl } from "./TripColorControl";
import { tripColorClass } from "./TripColor";
import styles from "./trip-detail.module.css";

const sections = [
  { id: "roteiro", label: "Roteiro" },
  { id: "orcamento", label: "Orçamento" },
  { id: "participantes", label: "Participantes" },
] as const;

function date(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

function period(trip: Trip) {
  if (trip.startDate && trip.endDate) return `${date(trip.startDate)} a ${date(trip.endDate)}`;
  if (trip.startDate) return `A partir de ${date(trip.startDate)}`;
  if (trip.endDate) return `Até ${date(trip.endDate)}`;
  return "Datas ainda não definidas";
}

export async function TripDetail({ id, section }: { id: string; section?: string }) {
  const token = await getSessionToken();
  if (!token) redirect("/entrar");

  let trip: Trip | undefined;
  let error: unknown;
  try {
    trip = await api.get<Trip>(`/trips/${encodeURIComponent(id)}`, { token });
  } catch (caught) {
    error = caught;
  }
  if (isApiError(error) && error.status === 401) redirect("/entrar");
  const inaccessible = isApiError(error) && (error.status === 403 || error.status === 404);
  const current = sections.find((item) => item.id === section) ?? sections[0];

  return <main className={styles.page}>
    <Link className={styles.back} href="/minhas-viagens">← Minhas viagens</Link>
    {!trip ? <ErrorState
      title={inaccessible ? "Viagem não encontrada ou acesso indisponível" : "Não foi possível carregar a viagem"}
      description={inaccessible ? "Confira se você tem acesso a esta viagem." : "Verifique sua conexão e tente novamente."}
      action={!inaccessible && <a className={styles.retry} href={`/minhas-viagens/${encodeURIComponent(id)}`}>Tentar novamente</a>}
    /> : <>
      <header className={[styles.header, tripColorClass(trip.color)].filter(Boolean).join(" ")}>
        <div className={styles.statusRow}><p className={styles.status}><TripStatusBadge status={trip.status} /></p>{trip.role === "OWNER" && <><TripStatusControl tripId={trip.id} status={trip.status} /><TripColorControl tripId={trip.id} color={trip.color ?? null} /></>}</div>
        <h1>{trip.name}</h1>
        {trip.description && <p className={styles.description}>{trip.description}</p>}
        <dl className={styles.meta}>
          <div><dt>Período</dt><dd>{period(trip)}</dd></div>
          <div><dt>Seu papel</dt><dd>{roleLabels[trip.role]}</dd></div>
        </dl>
      </header>
      <nav aria-label="Seções da viagem" className={styles.navigation}>
        {sections.map((item) => <Link key={item.id} href={`/minhas-viagens/${encodeURIComponent(id)}?secao=${item.id}`}
          aria-current={item.id === current.id ? "page" : undefined} className={styles.navLink}>{item.label}</Link>)}
      </nav>
      <section className={styles.section} aria-labelledby="trip-section-title">
        <h2 id="trip-section-title">{current.label}</h2>
        {current.id === "participantes" ? <Participants tripId={trip.id} creatorId={trip.createdBy} isOwner={trip.role === "OWNER"} /> : current.id === "roteiro" ? <Itinerary tripId={trip.id} currency={trip.currency} canEdit={trip.role !== "VIEWER"} startDate={trip.startDate} endDate={trip.endDate} /> : <Budget tripId={trip.id} creatorId={trip.createdBy} canEdit={trip.role !== "VIEWER"} />}
      </section>
    </>}
  </main>;
}
