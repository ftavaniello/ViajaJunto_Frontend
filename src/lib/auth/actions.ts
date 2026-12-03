"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ROUTES } from "@/components/layout/navigation";
import { api, defaultMessageFor } from "@/lib/api";
import { authErrorMessage } from "./messages";
import { getSessionToken, SESSION_COOKIE } from "./session";
import { validateLogin, validateRegister, type AuthFormState } from "./validation";

type AccessTokenResponse = {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
};

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}

async function startSession(token: AccessTokenResponse): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token.accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: token.expiresIn,
  });
}

// The forms validate before submitting; this only rejects requests that skipped them.
const INVALID_DATA_MESSAGE = defaultMessageFor(422);

export async function login(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = { email: readField(formData, "email").trim(), password: readField(formData, "password") };
  if (hasErrors(validateLogin(input))) return { error: INVALID_DATA_MESSAGE };

  try {
    await startSession(await api.post<AccessTokenResponse>("/auth/login", input));
  } catch (error) {
    return { error: authErrorMessage("login", error) };
  }

  // Outside the try: redirect() works by throwing.
  redirect(ROUTES.trips);
}

export async function register(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = {
    name: readField(formData, "name").trim(),
    email: readField(formData, "email").trim(),
    password: readField(formData, "password"),
  };
  if (hasErrors(validateRegister(input))) return { error: INVALID_DATA_MESSAGE };

  try {
    // The backend signs the new account in right away.
    await startSession(await api.post<AccessTokenResponse>("/auth/register", input));
  } catch (error) {
    return { error: authErrorMessage("register", error) };
  }

  redirect(ROUTES.trips);
}

/** Ends the session (on every device, per the backend) and returns to the home page. */
export async function logout(): Promise<void> {
  const token = await getSessionToken();

  if (token) {
    try {
      await api.post("/auth/logout", undefined, { token });
    } catch {
      // The token may already be expired or revoked; the local session ends anyway.
    }
  }

  (await cookies()).delete(SESSION_COOKIE);
  redirect(ROUTES.home);
}
