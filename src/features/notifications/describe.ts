import { roleLabels, statusLabels, type Trip, type TripStatus } from "@/features/trips/types";
import type { Notification, NotificationPayload } from "./types";

export type NotificationView = {
  /** Main sentence, in Portuguese. */
  text: string;
  /** Optional second line, such as a rejection reason. */
  detail?: string;
  /** Page the notification leads to, when there is one. */
  href?: string;
};

function str(payload: NotificationPayload, key: string): string | undefined {
  const value = payload[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function statusLabel(value: string | undefined): string | undefined {
  return value && value in statusLabels ? statusLabels[value as TripStatus].toLowerCase() : undefined;
}

function permissionLabel(value: string | undefined): string | undefined {
  return value && value in roleLabels ? roleLabels[value as Trip["role"]].toLowerCase() : undefined;
}

/**
 * Builds the Portuguese text of a notification from its type and payload.
 * The payload only carries names for the trip and the actor; people affected
 * by member changes are identified by id, so they are described relative to
 * the signed-in user. Unknown types get a generic text instead of failing.
 */
export function describeNotification(notification: Notification, currentUserId: string): NotificationView {
  const { payload, tripId } = notification;
  const actor = str(payload, "actorName") ?? "Alguém";
  const trip = str(payload, "tripName");
  const inTrip = trip ? `na viagem ${trip}` : "em uma das suas viagens";
  const ofTrip = trip ? `da viagem ${trip}` : "de uma das suas viagens";
  const aboutMe = str(payload, "subjectId") === currentUserId;
  const tripHref = tripId ? `/minhas-viagens/${encodeURIComponent(tripId)}` : undefined;
  const action = str(payload, "action");

  switch (notification.type) {
    case "MEMBER_JOINED": {
      const permission = permissionLabel(str(payload, "permission"));
      if (aboutMe) {
        const where = trip ? `à viagem ${trip}` : "a uma viagem";
        return { text: `${actor} adicionou você ${where}${permission ? ` como ${permission}` : ""}`, href: tripHref };
      }
      // Joining with an invite code: the actor is the person who joined.
      if (notification.actorId && notification.actorId === str(payload, "subjectId")) {
        return { text: `${actor} entrou ${inTrip}`, href: tripHref };
      }
      return { text: `${actor} adicionou um participante ${inTrip}`, href: tripHref };
    }
    case "MEMBER_REMOVED":
      // A removed person can no longer open the trip, so there is no link.
      return aboutMe
        ? { text: `${actor} removeu você ${ofTrip}` }
        : { text: `${actor} removeu um participante ${ofTrip}`, href: tripHref };
    case "MEMBER_PERMISSION_CHANGED": {
      const to = permissionLabel(str(payload, "to"));
      const target = aboutMe ? "sua permissão" : "a permissão de um participante";
      return { text: `${actor} mudou ${target} ${inTrip}${to ? ` para ${to}` : ""}`, href: tripHref };
    }
    case "DESTINATION_ADDED":
      return { text: `${actor} adicionou um destino ao roteiro ${ofTrip}`, href: tripHref };
    case "DESTINATION_UPDATED":
      return action === "reordered"
        ? { text: `${actor} reordenou o roteiro ${ofTrip}`, href: tripHref }
        : { text: `${actor} alterou um destino do roteiro ${ofTrip}`, href: tripHref };
    case "DESTINATION_REMOVED":
      return { text: `${actor} removeu um destino do roteiro ${ofTrip}`, href: tripHref };
    case "ACTIVITY_ADDED":
      return { text: `${actor} adicionou uma atividade ${inTrip}`, href: tripHref };
    case "ACTIVITY_UPDATED":
      return { text: `${actor} alterou uma atividade ${inTrip}`, href: tripHref };
    case "ACTIVITY_REMOVED":
      return { text: `${actor} removeu uma atividade ${inTrip}`, href: tripHref };
    case "BUDGET_CHANGED": {
      const verb = action === "created" ? "definiu" : action === "removed" ? "removeu" : "alterou";
      return { text: `${actor} ${verb} o orçamento ${ofTrip}`, href: tripHref };
    }
    case "TRIP_STATUS_CHANGED": {
      const to = statusLabel(str(payload, "to"));
      return { text: `${actor} mudou o status ${ofTrip}${to ? ` para ${to}` : ""}`, href: tripHref };
    }
    case "EXPENSE_ADDED": {
      const description = str(payload, "description");
      return { text: `${actor} adicionou a despesa ${description ? `“${description}” ` : ""}${inTrip}`, href: tripHref };
    }
    case "SUBMISSION_APPROVED":
    case "SUBMISSION_REJECTED": {
      const kind = str(payload, "catalog") === "DESTINATION" ? "destino" : "ponto turístico";
      const name = str(payload, "subjectName");
      const subject = `Sua sugestão de ${kind}${name ? ` “${name}”` : ""}`;
      if (notification.type === "SUBMISSION_APPROVED") return { text: `${subject} foi aprovada` };
      const reason = str(payload, "reason");
      return { text: `${subject} foi recusada`, detail: reason ? `Motivo: ${reason}` : undefined };
    }
    default:
      return { text: trip ? `Há uma novidade na viagem ${trip}` : "Você tem uma nova notificação", href: tripHref };
  }
}

const RELATIVE = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
const DATE = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

/** "agora", "há 5 minutos", "ontem"... and the full date after a week. */
export function formatRelativeTime(iso: string, now: number = Date.now()): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";

  const seconds = Math.round((time - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return "agora";
  if (abs < 3600) return RELATIVE.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return RELATIVE.format(Math.round(seconds / 3600), "hour");
  if (abs < 7 * 86400) return RELATIVE.format(Math.round(seconds / 86400), "day");
  return DATE.format(time);
}
