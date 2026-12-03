/**
 * Returns the backend base URL from NEXT_PUBLIC_API_URL, without a trailing slash.
 *
 * NEXT_PUBLIC_* variables are inlined at build time, so the variable must be
 * accessed literally (no dynamic `process.env[name]`) and a change requires
 * restarting `npm run dev` or rebuilding.
 */
export function getApiBaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_API_URL?.trim();

  if (!value) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set. Copy .env.example to .env.local and set the backend URL.",
    );
  }

  return value.replace(/\/+$/, "");
}
