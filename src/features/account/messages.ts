import { defaultMessageFor, isApiError } from "@/lib/api";
import { EMAIL_IN_USE_MESSAGE, UNEXPECTED_ERROR_MESSAGE } from "@/lib/auth/messages";

export const SESSION_EXPIRED_MESSAGE = "Sua sessão expirou. Entre novamente.";
export const OWNS_TRIPS_MESSAGE =
  "Você ainda é dono de viagens. Exclua essas viagens antes de excluir a conta.";

type AccountOperation = "load" | "update" | "delete";

/**
 * Portuguese message for a failed account request. The backend answers in
 * English, so HTTP errors are translated by status instead of shown as is.
 */
export function accountErrorMessage(operation: AccountOperation, error: unknown): string {
  if (!isApiError(error)) return UNEXPECTED_ERROR_MESSAGE;

  // Network, timeout and parse messages from the API client are already in Portuguese.
  if (error.kind !== "http" || error.status === undefined) return error.message;

  if (error.status === 401) return SESSION_EXPIRED_MESSAGE;
  if (operation === "update" && error.status === 409) return EMAIL_IN_USE_MESSAGE;
  if (operation === "delete" && error.status === 409) return OWNS_TRIPS_MESSAGE;

  return defaultMessageFor(error.status);
}
