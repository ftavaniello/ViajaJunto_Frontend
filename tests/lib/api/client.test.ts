import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

const BASE_URL = "http://api.test";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    return error as ApiError;
  }
  throw new Error("Expected the request to fail");
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", `${BASE_URL}/`);
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("apiRequest — success", () => {
  it("joins the base URL and path and parses JSON", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 1 }));

    await expect(api.get<{ id: number }>("trips")).resolves.toEqual({ id: 1 });
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE_URL}/trips`);
  });

  it("returns plain text when the response is not JSON", async () => {
    fetchMock.mockResolvedValue(
      new Response("Hello World!", { headers: { "Content-Type": "text/html; charset=utf-8" } }),
    );

    await expect(api.get("/")).resolves.toBe("Hello World!");
  });

  it("returns undefined for 204 No Content", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(api.delete("/trips/1")).resolves.toBeUndefined();
  });

  it("serializes the body as JSON with the right method and content type", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }, 201));

    await api.post("/users", { name: "Ana" });

    const init = fetchMock.mock.calls[0][1]!;
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ name: "Ana" }));
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });
});

describe("apiRequest — authentication", () => {
  it("sends the bearer token when provided", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));

    await api.get("/me", { token: "abc123" });

    const headers = fetchMock.mock.calls[0][1]!.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer abc123");
  });

  it("omits the Authorization header without a token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));

    await api.get("/public");

    const headers = fetchMock.mock.calls[0][1]!.headers as Record<string, string>;
    expect(headers).not.toHaveProperty("Authorization");
  });
});

describe("apiRequest — HTTP errors", () => {
  it("maps NestJS validation errors (message array) to details", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          statusCode: 400,
          message: ["email must be an email", "password is too short"],
          error: "Bad Request",
        },
        400,
      ),
    );

    const error = await captureError(api.post("/users", {}));
    expect(error.kind).toBe("http");
    expect(error.status).toBe(400);
    expect(error.message).toBe("email must be an email");
    expect(error.details).toEqual(["email must be an email", "password is too short"]);
  });

  it("uses the backend message for 4xx with a string message", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ statusCode: 401, message: "Credenciais inválidas", error: "Unauthorized" }, 401),
    );

    const error = await captureError(api.post("/auth/login", {}));
    expect(error.status).toBe(401);
    expect(error.message).toBe("Credenciais inválidas");
  });

  it("falls back to a default message when the body has none", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 404 }));

    const error = await captureError(api.get("/missing"));
    expect(error.status).toBe(404);
    expect(error.message).toBe("Recurso não encontrado.");
  });

  it("never exposes 5xx bodies to the user", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ statusCode: 500, message: "connection to db failed at 10.0.0.3" }, 500),
    );

    const error = await captureError(api.get("/trips"));
    expect(error.status).toBe(500);
    expect(error.message).toBe("Erro no servidor. Tente novamente mais tarde.");
  });

  it("reports a parse error when JSON is malformed", async () => {
    fetchMock.mockResolvedValue(
      new Response("{not json", { headers: { "Content-Type": "application/json" } }),
    );

    const error = await captureError(api.get("/trips"));
    expect(error.kind).toBe("parse");
  });
});

describe("apiRequest — connection failures", () => {
  it("maps a fetch TypeError to a network error", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    const error = await captureError(api.get("/trips"));
    expect(error.kind).toBe("network");
    expect(error.message).toMatch(/Não foi possível conectar/);
  });

  it("maps an exceeded timeout to a timeout error", async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason));
        }),
    );

    const error = await captureError(apiRequest("/slow", { timeoutMs: 20 }));
    expect(error.kind).toBe("timeout");
  });

  it("rethrows caller-initiated aborts untouched", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason));
        }),
    );

    const request = apiRequest("/trips", { signal: controller.signal });
    controller.abort();

    await expect(request).rejects.not.toBeInstanceOf(ApiError);
  });
});

describe("configuration", () => {
  it("fails clearly when NEXT_PUBLIC_API_URL is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");

    await expect(api.get("/")).rejects.toThrow(/NEXT_PUBLIC_API_URL is not set/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
