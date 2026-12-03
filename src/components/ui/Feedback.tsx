import type { ReactNode } from "react";
import styles from "./Feedback.module.css";

type MessageProps = {
  title: string;
  description?: string;
  action?: ReactNode;
};

type LoadingStateProps = {
  message?: string;
};

export function LoadingState({ message = "Carregando..." }: LoadingStateProps) {
  return (
    <div className={styles.loading} role="status">
      <span className={styles.spinner} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

/**
 * Loading state for a whole page: fills the content area below the header
 * and centers a larger indicator, so it stays visible while a route loads.
 */
export function PageLoadingState({ message = "Carregando..." }: LoadingStateProps) {
  return (
    <div className={styles.pageLoading} role="status">
      <span className={styles.pageSpinner} aria-hidden="true" />
      <span className={styles.pageMessage}>{message}</span>
    </div>
  );
}

export function ErrorState({ title, description, action }: MessageProps) {
  return (
    <section className={styles.errorContainer}>
      <div className={styles.message} role="alert">
        <span className={styles.errorIcon} aria-hidden="true">!</span>
        <div>
          <p className={styles.title}>{title}</p>
          {description && <p className={styles.description}>{description}</p>}
        </div>
      </div>
      {action && <div>{action}</div>}
    </section>
  );
}

export function EmptyState({ title, description, action }: MessageProps) {
  return (
    <section>
      <div className={styles.message}>
        <svg className={styles.emptyIcon} aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 5h16v14H4z" />
          <path d="M4 14h5l1.5 2h3l1.5-2h5" />
        </svg>
        <div>
          <p className={styles.title}>{title}</p>
          {description && <p className={styles.description}>{description}</p>}
        </div>
      </div>
      {action && <div className={styles.action}>{action}</div>}
    </section>
  );
}
