"use client";

import { startTransition, useActionState, useState, type ChangeEvent, type FormEvent } from "react";
import type { AuthFormState, FieldErrors } from "@/lib/auth/validation";

type AuthAction = (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;

type Options<T extends Record<string, string>> = {
  initialValues: T;
  /** Field names in the order they appear in the form. */
  fields: Array<keyof T & string>;
  validate: (values: T) => FieldErrors<T>;
  action: AuthAction;
};

/**
 * Controlled form that validates on submit, focuses the first invalid field and
 * only then calls the Server Action. After the first submit, errors update as
 * the person types. Values are kept when the action returns an error.
 */
export function useAuthForm<T extends Record<string, string>>({
  initialValues,
  fields,
  validate,
  action,
}: Options<T>) {
  const [state, formAction, pending] = useActionState(action, {});
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors<T>>({});
  const [submitted, setSubmitted] = useState(false);

  function field(name: keyof T & string) {
    return {
      name,
      value: values[name],
      error: errors[name],
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        const next = { ...values, [name]: event.target.value };
        setValues(next);
        if (submitted) setErrors(validate(next));
      },
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const nextErrors = validate(values);

    setSubmitted(true);
    setErrors(nextErrors);

    const invalid = fields.find((name) => nextErrors[name]);
    if (invalid) {
      const input = form.elements.namedItem(invalid);
      if (input instanceof HTMLElement) input.focus();
      return;
    }

    const formData = new FormData(form);
    startTransition(() => formAction(formData));
  }

  return { error: state.error, pending, field, handleSubmit };
}
