import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api";
import {
  authErrorMessage,
  EMAIL_IN_USE_MESSAGE,
  INVALID_CREDENTIALS_MESSAGE,
  UNEXPECTED_ERROR_MESSAGE,
} from "@/lib/auth/messages";

function httpError(status: number, message = "English text from the backend") {
  return new ApiError("http", message, { status });
}

describe("authErrorMessage", () => {
  it("translates wrong credentials on login", () => {
    expect(authErrorMessage("login", httpError(401, "Invalid email or password"))).toBe(
      INVALID_CREDENTIALS_MESSAGE,
    );
  });

  it("translates an email already in use on sign-up", () => {
    expect(
      authErrorMessage("register", httpError(409, "An account with this email already exists")),
    ).toBe(EMAIL_IN_USE_MESSAGE);
  });

  it.each([
    [422, "Dados inválidos. Verifique as informações e tente novamente."],
    [429, "Muitas tentativas. Aguarde um momento e tente novamente."],
    [500, "Erro no servidor. Tente novamente mais tarde."],
  ])("never shows the backend text for %i", (status, expected) => {
    expect(authErrorMessage("login", httpError(status))).toBe(expected);
    expect(authErrorMessage("register", httpError(status))).toBe(expected);
  });

  it("keeps the API client's Portuguese message for connection failures", () => {
    const error = new ApiError("network", "Não foi possível conectar ao servidor.");
    expect(authErrorMessage("login", error)).toBe("Não foi possível conectar ao servidor.");
  });

  it("uses a generic message for unexpected errors", () => {
    expect(authErrorMessage("register", new Error("NEXT_PUBLIC_API_URL is not set"))).toBe(
      UNEXPECTED_ERROR_MESSAGE,
    );
  });
});
