"use client";

import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import { UNEXPECTED_ERROR_MESSAGE } from "@/lib/auth/messages";
import { validateProfile, type FieldErrors, type ProfileInput } from "@/lib/auth/validation";
import { updateProfile } from "./actions";
import styles from "./account.module.css";

const FIELDS: Array<keyof ProfileInput> = ["name", "email"];

/** Edits the name and email. Validates on submit and keeps the values on errors. */
export function ProfileForm({ initialValues }: { initialValues: ProfileInput }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors<ProfileInput>>({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  function field(name: keyof ProfileInput) {
    return {
      name,
      value: values[name],
      error: errors[name],
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        const next = { ...values, [name]: event.target.value };
        setValues(next);
        setNotice("");
        if (submitted) setErrors(validateProfile(next));
      },
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const nextErrors = validateProfile(values);

    setSubmitted(true);
    setErrors(nextErrors);
    setError("");
    setNotice("");

    const invalid = FIELDS.find((name) => nextErrors[name]);
    if (invalid) {
      const input = form.elements.namedItem(invalid);
      if (input instanceof HTMLElement) input.focus();
      return;
    }

    startTransition(async () => {
      try {
        const result = await updateProfile(values);
        if (result.error) {
          setError(result.error);
          return;
        }
        if (result.data) setValues({ name: result.data.name, email: result.data.email });
        setNotice(result.data ? "Dados atualizados." : "Nenhuma alteração para salvar.");
      } catch {
        setError(UNEXPECTED_ERROR_MESSAGE);
      }
    });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {error && <ErrorState title="Não foi possível salvar" description={error} />}
      <FormField label="Nome" autoComplete="name" required maxLength={80} {...field("name")} />
      <FormField label="E-mail" type="email" autoComplete="email" required maxLength={254} {...field("email")} />
      <div className={styles.formFooter}>
        <Button type="submit" loading={pending}>Salvar alterações</Button>
        <p className={styles.notice} role="status">{notice}</p>
      </div>
    </form>
  );
}
