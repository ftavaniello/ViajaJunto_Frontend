import { api } from "@/lib/api";
import { accountErrorMessage } from "./messages";
import type { Profile, Result, VisitedCountry } from "./types";

/** Loads the signed-in account. Server only: the token comes from the session cookie. */
export async function loadProfile(token: string): Promise<Result<Profile>> {
  try {
    return { data: await api.get<Profile>("/auth/me", { token }) };
  } catch (error) {
    return { error: accountErrorMessage("load", error) };
  }
}

/** Countries of the destinations in the account's completed trips, sorted by name. */
export async function loadVisitedCountries(token: string): Promise<Result<VisitedCountry[]>> {
  try {
    return { data: await api.get<VisitedCountry[]>("/users/me/visited-countries", { token }) };
  } catch (error) {
    return { error: accountErrorMessage("load", error) };
  }
}
