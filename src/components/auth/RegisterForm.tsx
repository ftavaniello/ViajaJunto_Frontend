"use client";

import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import { register } from "@/lib/auth/actions";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, validateRegister } from "@/lib/auth/validation";
import { useAuthForm } from "./useAuthForm";
import styles from "./AuthForm.module.css";

export function RegisterForm() {
  const { error, pending, field, handleSubmit } = useAuthForm({
    initialValues: { name: "", email: "", password: "" },
    fields: ["name", "email", "password"],
    validate: validateRegister,
    action: register,
  });

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {error && <ErrorState title="Não foi possível criar a conta" description={error} />}
      <FormField label="Nome" autoComplete="name" required {...field("name")} />
      <FormField label="E-mail" type="email" autoComplete="email" required {...field("email")} />
      <FormField
        label="Senha"
        type="password"
        autoComplete="new-password"
        required
        helpText={`Use de ${PASSWORD_MIN_LENGTH} a ${PASSWORD_MAX_LENGTH} caracteres.`}
        {...field("password")}
      />
      <Button type="submit" loading={pending} className={styles.submit}>
        Criar conta
      </Button>
    </form>
  );
}
