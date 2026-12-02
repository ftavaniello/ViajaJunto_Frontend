import * as Flags from "country-flag-icons/react/3x2";
import styles from "./account.module.css";

type FlagName = Exclude<keyof typeof Flags, "default">;

function isFlagName(code: string): code is FlagName {
  return Object.hasOwn(Flags, code) && code !== "default";
}

/**
 * Decorative flag for an ISO 3166-1 alpha-2 code, drawn as SVG (Windows does
 * not render flag emoji). Falls back to a globe when the code is unknown.
 * Server Component only: importing it from a Client Component would ship
 * every flag to the browser.
 */
export function CountryFlag({ code }: { code: string | null }) {
  const upper = code?.toUpperCase();

  if (upper && isFlagName(upper)) {
    const Flag = Flags[upper];
    return <Flag className={styles.flag} aria-hidden="true" focusable="false" />;
  }

  return (
    <span className={`${styles.flag} ${styles.flagFallback}`} aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
    </span>
  );
}
