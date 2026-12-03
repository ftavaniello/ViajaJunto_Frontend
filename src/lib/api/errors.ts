export type ApiErrorKind = "network" | "timeout" | "http" | "parse";

type ApiErrorOptions = {
  status?: number;
  details?: string[];
  cause?: unknown;
};

/**
 * Single error type thrown by the API client. `message` is user-facing
 * (Portuguese) and safe to render; `kind` and `status` drive UI decisions.
 */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  readonly details: string[];

  constructor(kind: ApiErrorKind, message: string, options: ApiErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = options.status;
    this.details = options.details ?? [];
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

const DEFAULT_HTTP_MESSAGES: Record<number, string> = {
  400: "Dados inválidos. Verifique as informações e tente novamente.",
  401: "Sua sessão expirou. Entre novamente.",
  403: "Você não tem permissão para realizar esta ação.",
  404: "Recurso não encontrado.",
  409: "Esta operação entra em conflito com dados existentes.",
  422: "Dados inválidos. Verifique as informações e tente novamente.",
  429: "Muitas tentativas. Aguarde um momento e tente novamente.",
};

const SERVER_ERROR_MESSAGE = "Erro no servidor. Tente novamente mais tarde.";
const UNKNOWN_ERROR_MESSAGE = "Não foi possível concluir a requisição.";

export const NETWORK_ERROR_MESSAGE =
  "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";
export const TIMEOUT_ERROR_MESSAGE =
  "O servidor demorou para responder. Tente novamente.";
export const PARSE_ERROR_MESSAGE = "Resposta inesperada do servidor.";

/** User-facing message for an HTTP status, without the backend's text. */
export function defaultMessageFor(status: number): string {
  if (status >= 500) return SERVER_ERROR_MESSAGE;
  return DEFAULT_HTTP_MESSAGES[status] ?? UNKNOWN_ERROR_MESSAGE;
}

/**
 * Builds an ApiError from a non-2xx response. Understands the NestJS error
 * shape `{ statusCode, message: string | string[], error }`.
 *
 * 5xx bodies are never shown to the user (they may leak internals); a generic
 * message is used instead.
 */
export function toHttpError(status: number, body: unknown): ApiError {
  let message: string | undefined;
  let details: string[] = [];

  if (status < 500 && body && typeof body === "object" && "message" in body) {
    const raw = (body as { message: unknown }).message;
    if (Array.isArray(raw)) {
      details = raw.filter((item): item is string => typeof item === "string");
      message = details[0];
    } else if (typeof raw === "string" && raw.trim()) {
      message = raw;
    }
  }

  return new ApiError("http", message ?? defaultMessageFor(status), { status, details });
}
