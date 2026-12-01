import type { ReactNode } from "react";
import styles from "./AuthCard.module.css";

type AuthCardProps = {
  title: string;
  description: string;
  /** The form, or the state shown while it loads. */
  children: ReactNode;
  /** Link to the other access screen. */
  footer: ReactNode;
};

/** Centered card shared by the login and sign-up screens. */
export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <div className={styles.page}>
      <section className={styles.card} aria-labelledby="auth-title">
        <h1 id="auth-title" className={styles.title}>
          {title}
        </h1>
        <p className={styles.description}>{description}</p>
        <div className={styles.body}>{children}</div>
        <p className={styles.footer}>{footer}</p>
      </section>
    </div>
  );
}
