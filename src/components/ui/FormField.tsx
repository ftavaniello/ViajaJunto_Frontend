"use client";

import { useId, useState, type ComponentPropsWithoutRef } from "react";
import styles from "./FormField.module.css";

type FormFieldProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "type" | "aria-invalid"
> & {
  label: string;
  type?: "text" | "email" | "password" | "date";
  helpText?: string;
  error?: string;
};

export function FormField({
  id,
  label,
  type = "text",
  helpText,
  error,
  disabled = false,
  required = false,
  className,
  "aria-describedby": describedBy,
  ...inputProps
}: FormFieldProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const [showPassword, setShowPassword] = useState(false);
  const helpId = helpText ? `${inputId}-help` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const descriptions = [describedBy, helpId, errorId].filter(Boolean).join(" ");
  const inputType = type === "password" && showPassword ? "text" : type;

  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")}>
      <label className={styles.label} htmlFor={inputId}>
        {label}{required && <span aria-hidden="true"> *</span>}
      </label>
      <div className={styles.control}>
        <input
          {...inputProps}
          id={inputId}
          className={[styles.input, type === "password" && styles.passwordInput].filter(Boolean).join(" ")}
          type={inputType}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={descriptions || undefined}
        />
        {type === "password" && (
          <button
            className={styles.visibility}
            type="button"
            disabled={disabled}
            aria-label={showPassword ? `Ocultar ${label}` : `Mostrar ${label}`}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {showPassword && <path d="M4 4l16 16" />}
            </svg>
          </button>
        )}
      </div>
      {helpText && <p id={helpId} className={styles.help}>{helpText}</p>}
      {error && <p id={errorId} className={styles.error}>{error}</p>}
    </div>
  );
}
