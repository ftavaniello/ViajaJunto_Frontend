"use server";

import { api, defaultMessageFor, isApiError } from "@/lib/api";
import { UNEXPECTED_ERROR_MESSAGE } from "@/lib/auth/messages";
import { getSessionToken } from "@/lib/auth/session";
import type { NotificationPage, Result } from "./types";

/** Notifications loaded per page in the header panel. */
const PAGE_SIZE = 10;
const SESSION_EXPIRED_MESSAGE = "Sua sessão expirou. Entre novamente.";

function errorMessage(error: unknown): string {
  if (!isApiError(error)) return UNEXPECTED_ERROR_MESSAGE;
  // Network, timeout and parse messages from the API client are already in Portuguese.
  if (error.kind !== "http" || error.status === undefined) return error.message;
  if (error.status === 401) return SESSION_EXPIRED_MESSAGE;
  return defaultMessageFor(error.status);
}

/** Runs an authenticated request and turns failures into a Portuguese message. */
async function withToken<T>(request: (token: string) => Promise<T>): Promise<Result<T>> {
  const token = await getSessionToken();
  if (!token) return { error: SESSION_EXPIRED_MESSAGE };
  try {
    return { data: await request(token) };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

/** How many notifications are unread, for the badge on the bell. */
export async function getUnreadCount(): Promise<Result<number>> {
  return withToken(async (token) => (await api.get<{ unread: number }>("/notifications/unread-count", { token })).unread);
}

/** A page of notifications, unread first and newest first within each group. */
export async function listNotifications(page: number): Promise<Result<NotificationPage>> {
  const params = new URLSearchParams({ page: String(Math.max(1, Math.trunc(page))), limit: String(PAGE_SIZE) });
  return withToken((token) => api.get<NotificationPage>(`/notifications?${params}`, { token }));
}

export async function markAsRead(id: string): Promise<Result<true>> {
  return withToken(async (token) => {
    await api.patch(`/notifications/${encodeURIComponent(id)}/read`, undefined, { token });
    return true as const;
  });
}

export async function markAllAsRead(): Promise<Result<true>> {
  return withToken(async (token) => {
    await api.patch("/notifications/read-all", undefined, { token });
    return true as const;
  });
}
