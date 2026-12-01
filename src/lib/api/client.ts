import { getApiBaseUrl } from "./config";
import {
  ApiError,
  NETWORK_ERROR_MESSAGE,
  PARSE_ERROR_MESSAGE,
  TIMEOUT_ERROR_MESSAGE,
  toHttpError,
} from "./errors";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiRequestOptions = {
  method?: HttpMethod;
  /** Serialized as JSON. */
  body?: unknown;
  /** Sent as `Authorization: Bearer <token>` when provided. */
  token?: string;
  headers?: Record<string, string>;
  /** Defaults to DEFAULT_TIMEOUT_MS. */
  timeoutMs?: number;
  /** Lets the caller cancel the request (e.g. on component unmount). */
  signal?: AbortSignal;
};

export const DEFAULT_TIMEOUT_MS = 10_000;

function buildUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) return undefined;

  const text = await response.text();
  if (!text) return undefined;

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return text;

  try {
    return JSON.parse(text);
  } catch (error) {
    throw new ApiError("parse", PARSE_ERROR_MESSAGE, { status: response.status, cause: error });
  }
}

/**
 * Shared entry point for every backend call. Resolves with the parsed body
 * (JSON, text, or undefined for empty responses) and rejects only with ApiError.
 */
export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = "GET", body, token, headers, timeoutMs = DEFAULT_TIMEOUT_MS, signal } = options;

  // Resolved outside the try below so a missing config is not reported as a network error.
  const url = buildUrl(path);

  const requestHeaders: Record<string, string> = { Accept: "application/json", ...headers };
  if (body !== undefined) requestHeaders["Content-Type"] = "application/json";
  if (token) requestHeaders.Authorization = `Bearer ${token}`;

  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: combinedSignal,
    });
  } catch (error) {
    if (timeoutSignal.aborted) {
      throw new ApiError("timeout", TIMEOUT_ERROR_MESSAGE, { cause: error });
    }
    // Caller-initiated aborts are rethrown untouched so callers can ignore them.
    if (signal?.aborted) throw error;
    // fetch rejects with TypeError for DNS failures, refused connections and CORS blocks.
    throw new ApiError("network", NETWORK_ERROR_MESSAGE, { cause: error });
  }

  const data = await readBody(response);

  if (!response.ok) throw toHttpError(response.status, data);

  return data as T;
}

type BodylessOptions = Omit<ApiRequestOptions, "method" | "body">;

export const api = {
  get: <T = unknown>(path: string, options?: BodylessOptions) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T = unknown>(path: string, body?: unknown, options?: BodylessOptions) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  put: <T = unknown>(path: string, body?: unknown, options?: BodylessOptions) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  patch: <T = unknown>(path: string, body?: unknown, options?: BodylessOptions) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T = unknown>(path: string, options?: BodylessOptions) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
