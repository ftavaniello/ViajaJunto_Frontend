import type { ComponentPropsWithoutRef, ReactNode } from "react";
import styles from "./Button.module.css";

type CommonProps = Omit<ComponentPropsWithoutRef<"button">, "children"> & {
  children: ReactNode;
  loading?: boolean;
};

type ButtonProps = CommonProps &
  (
    | { variant?: "primary" | "secondary" | "text" }
    | { variant: "icon"; "aria-label": string }
  );

export function Button({
  children,
  className,
  disabled = false,
  loading = false,
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={[styles.button, styles[variant], className]
        .filter(Boolean)
        .join(" ")}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      <span className={loading ? styles.loadingContent : undefined}>
        {children}
      </span>
      {loading && <span className={styles.srOnly}>Carregando</span>}
    </button>
  );
}
