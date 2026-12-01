import Link from "next/link";
import { Children, type ReactNode } from "react";
import styles from "./Card.module.css";

type HeadingLevel = 2 | 3 | 4;

export type CardProps = {
  title: ReactNode;
  /** Heading level of the title, to fit the page outline. Defaults to 3. */
  headingLevel?: HeadingLevel;
  /** Short context above the title, e.g. a country or a status. */
  eyebrow?: ReactNode;
  /**
   * Optional image (e.g. `<img>` or `next/image`) shown at the top in a 16:9 frame.
   * Give it a meaningful `alt`, or `alt=""` when the title already describes it.
   */
  media?: ReactNode;
  /** Makes the whole card open this route. The link lives on the title. */
  href?: string;
  /** Free content: description, period, metadata. */
  children?: ReactNode;
  /** Bottom row for metadata or actions. Actions stay clickable on interactive cards. */
  footer?: ReactNode;
  className?: string;
};

export function Card({
  title,
  headingLevel = 3,
  eyebrow,
  media,
  href,
  children,
  footer,
  className,
}: CardProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <article
      className={[styles.card, href && styles.interactive, className].filter(Boolean).join(" ")}
    >
      {media && <div className={styles.media}>{media}</div>}

      <div className={styles.body}>
        {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
        <Heading className={styles.title}>
          {href ? (
            <Link href={href} className={styles.titleLink}>
              {title}
            </Link>
          ) : (
            title
          )}
        </Heading>
        {children && <div className={styles.content}>{children}</div>}
      </div>

      {footer && <div className={styles.footer}>{footer}</div>}
    </article>
  );
}

type CardGridProps = {
  children: ReactNode;
  /** Accessible name for the list, when the surrounding heading does not provide one. */
  "aria-label"?: string;
  className?: string;
};

/** Responsive list of cards: one column on phones, as many as fit on wider screens. */
export function CardGrid({ children, className, ...props }: CardGridProps) {
  return (
    <ul {...props} className={[styles.grid, className].filter(Boolean).join(" ")}>
      {Children.map(children, (child) => child && <li className={styles.gridItem}>{child}</li>)}
    </ul>
  );
}
