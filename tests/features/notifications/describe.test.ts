import { describe, expect, it } from "vitest";
import { describeNotification, formatRelativeTime } from "@/features/notifications/describe";
import type { Notification } from "@/features/notifications/types";

const ME = "user-me";
const TRIP = "trip-1";

function notification(type: string, payload: Notification["payload"] = {}, extra: Partial<Notification> = {}): Notification {
  return {
    id: "n1",
    tripId: TRIP,
    type,
    actorId: "user-ana",
    payload: { tripName: "Férias no Sul", actorName: "Ana", ...payload },
    read: false,
    readAt: null,
    createdAt: "2026-12-02T12:00:00.000Z",
    ...extra,
  };
}

const text = (n: Notification) => describeNotification(n, ME).text;

describe("describeNotification", () => {
  it("links trip notifications to the trip page", () => {
    expect(describeNotification(notification("ACTIVITY_ADDED"), ME)).toEqual({
      text: "Ana adicionou uma atividade na viagem Férias no Sul",
      href: "/minhas-viagens/trip-1",
    });
  });

  it("describes members relative to the signed-in user", () => {
    expect(text(notification("MEMBER_JOINED", { subjectId: ME, permission: "EDITOR" }))).toBe(
      "Ana adicionou você à viagem Férias no Sul como editor",
    );
    expect(text(notification("MEMBER_JOINED", { subjectId: "user-ana" }))).toBe("Ana entrou na viagem Férias no Sul");
    expect(text(notification("MEMBER_JOINED", { subjectId: "user-bia" }))).toBe(
      "Ana adicionou um participante na viagem Férias no Sul",
    );
    expect(text(notification("MEMBER_PERMISSION_CHANGED", { subjectId: ME, to: "VIEWER" }))).toBe(
      "Ana mudou sua permissão na viagem Férias no Sul para visualizador",
    );
    expect(text(notification("MEMBER_PERMISSION_CHANGED", { subjectId: "user-bia", to: "EDITOR" }))).toBe(
      "Ana mudou a permissão de um participante na viagem Férias no Sul para editor",
    );
  });

  it("does not link to a trip the user was removed from", () => {
    expect(describeNotification(notification("MEMBER_REMOVED", { subjectId: ME }), ME)).toEqual({
      text: "Ana removeu você da viagem Férias no Sul",
    });
    expect(describeNotification(notification("MEMBER_REMOVED", { subjectId: "user-bia" }), ME).href).toBe(
      "/minhas-viagens/trip-1",
    );
  });

  it.each([
    ["DESTINATION_ADDED", {}, "Ana adicionou um destino ao roteiro da viagem Férias no Sul"],
    ["DESTINATION_UPDATED", {}, "Ana alterou um destino do roteiro da viagem Férias no Sul"],
    ["DESTINATION_UPDATED", { action: "reordered" }, "Ana reordenou o roteiro da viagem Férias no Sul"],
    ["DESTINATION_REMOVED", {}, "Ana removeu um destino do roteiro da viagem Férias no Sul"],
    ["ACTIVITY_UPDATED", {}, "Ana alterou uma atividade na viagem Férias no Sul"],
    ["ACTIVITY_REMOVED", {}, "Ana removeu uma atividade na viagem Férias no Sul"],
    ["BUDGET_CHANGED", { action: "created" }, "Ana definiu o orçamento da viagem Férias no Sul"],
    ["BUDGET_CHANGED", { action: "updated" }, "Ana alterou o orçamento da viagem Férias no Sul"],
    ["BUDGET_CHANGED", { action: "removed" }, "Ana removeu o orçamento da viagem Férias no Sul"],
    ["TRIP_STATUS_CHANGED", { from: "PLANNING", to: "COMPLETED" }, "Ana mudou o status da viagem Férias no Sul para concluída"],
    ["EXPENSE_ADDED", { description: "Jantar", amount: 240 }, "Ana adicionou a despesa “Jantar” na viagem Férias no Sul"],
  ])("describes %s %j", (type, payload, expected) => {
    expect(text(notification(type, payload))).toBe(expected);
  });

  it("describes moderation results without a link", () => {
    const approved = notification(
      "SUBMISSION_APPROVED",
      { tripName: null, catalog: "DESTINATION", subjectName: "Gramado" },
      { tripId: null },
    );
    expect(describeNotification(approved, ME)).toEqual({ text: "Sua sugestão de destino “Gramado” foi aprovada" });

    const rejected = notification(
      "SUBMISSION_REJECTED",
      { tripName: null, catalog: "TOURIST_SPOT", subjectName: "Mirante", reason: "Duplicado" },
      { tripId: null },
    );
    expect(describeNotification(rejected, ME)).toEqual({
      text: "Sua sugestão de ponto turístico “Mirante” foi recusada",
      detail: "Motivo: Duplicado",
    });
  });

  it("copes with missing names and unknown types", () => {
    expect(text(notification("ACTIVITY_ADDED", { actorName: null, tripName: null }))).toBe(
      "Alguém adicionou uma atividade em uma das suas viagens",
    );
    expect(text(notification("SOMETHING_NEW"))).toBe("Há uma novidade na viagem Férias no Sul");
    expect(text(notification("SOMETHING_NEW", { tripName: null }))).toBe("Você tem uma nova notificação");
  });
});

describe("formatRelativeTime", () => {
  const now = Date.parse("2026-12-02T12:00:00.000Z");

  it.each([
    ["2026-12-02T11:59:30.000Z", "agora"],
    ["2026-12-02T11:55:00.000Z", "há 5 minutos"],
    ["2026-12-02T09:00:00.000Z", "há 3 horas"],
    ["2026-12-01T12:00:00.000Z", "ontem"],
  ])("formats %s as %s", (iso, expected) => {
    expect(formatRelativeTime(iso, now)).toBe(expected);
  });

  it("shows the date after a week and nothing for invalid input", () => {
    expect(formatRelativeTime("2026-11-01T12:00:00.000Z", now)).toMatch(/01 de nov\.? de 2026/);
    expect(formatRelativeTime("invalid", now)).toBe("");
  });
});
