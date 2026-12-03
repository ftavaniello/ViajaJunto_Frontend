import { statusLabels, type TripStatus } from "./types";
import styles from "./trip-status-badge.module.css";

/** Status of a trip as a coloured pill: yellow while planning, green when confirmed, blue when completed. */
export function TripStatusBadge({ status }: { status: TripStatus }) {
  return <span className={styles.badge} data-status={status}>{statusLabels[status]}</span>;
}
