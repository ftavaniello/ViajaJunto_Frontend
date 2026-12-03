/** Account returned by `GET /auth/me` and `PATCH /users/:id`. */
export type Profile = {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  createdAt: string;
};

/** Item of `GET /users/me/visited-countries`: a country from the user's completed trips. */
export type VisitedCountry = {
  country: string | null;
  /** ISO 3166-1 alpha-2; null when the catalog does not know it. */
  countryCode: string | null;
  tripCount: number;
};

export type Result<T> = { data: T; error?: never } | { data?: never; error: string };
