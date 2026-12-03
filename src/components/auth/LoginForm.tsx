"use client";

import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import { login } from "@/lib/auth/actions";
import { validateLogin } from "@/lib/auth/validation";
import { useAuthForm } from "./useAuthForm";
import styles from "./AuthForm.module.css";

export function LoginForm() {
  const { error, pending, field, handleSubmit } = useAuthForm({
    initialValues: { email: "", password: "" },
    fields: ["email", "password"],
    validate: validateLogin,
    action: login,
  });

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {error && <ErrorState title="Não foi possível entrar" description={error} />}
      <FormField label="E-mail" type="email" autoComplete="email" required {...field("email")} />
      <FormField label="Senha" type="password" autoComplete="current-password" required {...field("password")} />
      <Button type="submit" loading={pending} className={styles.submit}>
        Entrar
      </Button>
    </form>
  );
}
