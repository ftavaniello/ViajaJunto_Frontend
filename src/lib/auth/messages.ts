import { defaultMessageFor, isApiError } from "@/lib/api";

export const INVALID_CREDENTIALS_MESSAGE = "E-mail ou senha incorretos.";
export const EMAIL_IN_USE_MESSAGE = "Já existe uma conta com este e-mail.";
export const UNEXPECTED_ERROR_MESSAGE = "Não foi possível concluir a requisição. Tente novamente.";

type AuthOperation = "login" | "register";

/**
 * Portuguese message for a failed login or sign-up. The backend answers in
 * English, so HTTP errors are translated by status instead of shown as is.
 */
export function authErrorMessage(operation: AuthOperation, error: unknown): string {
  if (!isApiError(error)) return UNEXPECTED_ERROR_MESSAGE;

  // Network, timeout and parse messages from the API client are already in Portuguese.
  if (error.kind !== "http" || error.status === undefined) return error.message;

  if (operation === "login" && error.status === 401) return INVALID_CREDENTIALS_MESSAGE;
  if (operation === "register" && error.status === 409) return EMAIL_IN_USE_MESSAGE;

  return defaultMessageFor(error.status);
}
