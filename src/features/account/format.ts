// UTC keeps the server and the browser on the same month.
const MONTH_YEAR = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

/** "Membro desde dezembro de 2026" from the account creation date (ISO 8601). */
export function formatMemberSince(createdAt: string): string | null {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  return `Membro desde ${MONTH_YEAR.format(date)}`;
}

export function formatCountryCount(count: number): string {
  return count === 1 ? "1 país visitado" : `${count} países visitados`;
}

export function formatTripCount(count: number): string {
  return count === 1 ? "1 viagem concluída" : `${count} viagens concluídas`;
}
