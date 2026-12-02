"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { api, defaultMessageFor } from "@/lib/api";
import { getSession, getSessionToken, SESSION_COOKIE } from "@/lib/auth/session";
import { validateProfile, type ProfileInput } from "@/lib/auth/validation";
import { accountErrorMessage, SESSION_EXPIRED_MESSAGE } from "./messages";
import type { Profile, Result } from "./types";

// The form validates before submitting; this only rejects requests that skipped it.
const INVALID_DATA_MESSAGE = defaultMessageFor(422);

/**
 * Saves the name and email of the signed-in account. Only the fields that
 * changed are sent. The account id comes from the session, never from the
 * client. Refreshes the page so the header shows the new name.
 */
export async function updateProfile(input: ProfileInput): Promise<Result<Profile | null>> {
  const values = { name: input.name.trim(), email: input.email.trim() };
  if (Object.keys(validateProfile(values)).length > 0) return { error: INVALID_DATA_MESSAGE };

  const [token, user] = await Promise.all([getSessionToken(), getSession()]);
  if (!token || !user) return { error: SESSION_EXPIRED_MESSAGE };

  const changes: Partial<ProfileInput> = {};
  if (values.name !== user.name) changes.name = values.name;
  // The backend compares emails case-insensitively.
  if (values.email.toLowerCase() !== user.email.toLowerCase()) changes.email = values.email;
  if (Object.keys(changes).length === 0) return { data: null };

  let profile: Profile;
  try {
    profile = await api.patch<Profile>(`/users/${encodeURIComponent(user.id)}`, changes, { token });
  } catch (error) {
    return { error: accountErrorMessage("update", error) };
  }

  refresh();
  return { data: profile };
}

/**
 * Permanently deletes the signed-in account and ends the local session. The
 * caller navigates away on success; the action does not redirect, because the
 * client would receive the redirect as a rejected promise. Fails with 409
 * while the account still owns trips.
 */
export async function deleteAccount(): Promise<Result<true>> {
  const [token, user] = await Promise.all([getSessionToken(), getSession()]);
  if (!token || !user) return { error: SESSION_EXPIRED_MESSAGE };

  try {
    await api.delete(`/users/${encodeURIComponent(user.id)}`, { token });
  } catch (error) {
    return { error: accountErrorMessage("delete", error) };
  }

  (await cookies()).delete(SESSION_COOKIE);
  return { data: true };
}
