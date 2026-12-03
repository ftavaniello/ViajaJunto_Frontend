import { getInitials } from "@/components/layout/navigation";
import styles from "./avatar.module.css";

export type AvatarTone = "accent" | "primary" | "subtle";

/**
 * Initials of a person in a circle. It is decorative: the name is always
 * written next to it, so screen readers skip it.
 */
export function Avatar({ name, tone = "subtle", size = "md" }: { name?: string | null; tone?: AvatarTone; size?: "sm" | "md" }) {
  return <span className={styles.avatar} data-tone={tone} data-size={size} aria-hidden="true">{name ? getInitials(name) : "?"}</span>;
}
