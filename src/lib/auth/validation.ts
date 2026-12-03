/** Limits mirror the backend DTOs (RegisterDto and LoginDto). */
export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 80;
export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export type LoginInput = { email: string; password: string };
export type RegisterInput = { name: string; email: string; password: string };

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

/** State returned by the auth Server Actions to their forms. */
export type AuthFormState = { error?: string };

// Basic shape check; the backend has the final word and answers 422 otherwise.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return "Informe seu e-mail.";
  if (email.length > EMAIL_MAX_LENGTH) {
    return `O e-mail deve ter no máximo ${EMAIL_MAX_LENGTH} caracteres.`;
  }
  if (!EMAIL_PATTERN.test(email)) return "Informe um e-mail válido.";
  return undefined;
}

export function validateLogin(input: LoginInput): FieldErrors<LoginInput> {
  const errors: FieldErrors<LoginInput> = {};

  const email = validateEmail(input.email);
  if (email) errors.email = email;

  if (!input.password) {
    errors.password = "Informe sua senha.";
  } else if (input.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `A senha deve ter no máximo ${PASSWORD_MAX_LENGTH} caracteres.`;
  }

  return errors;
}

function validateName(value: string): string | undefined {
  const name = value.trim();
  if (!name) return "Informe seu nome.";
  if (name.length < NAME_MIN_LENGTH) return `O nome deve ter pelo menos ${NAME_MIN_LENGTH} caracteres.`;
  if (name.length > NAME_MAX_LENGTH) return `O nome deve ter no máximo ${NAME_MAX_LENGTH} caracteres.`;
  return undefined;
}

export type ProfileInput = { name: string; email: string };

/** Same name and email rules as the sign-up (UpdateUserDto mirrors RegisterDto). */
export function validateProfile(input: ProfileInput): FieldErrors<ProfileInput> {
  const errors: FieldErrors<ProfileInput> = {};

  const name = validateName(input.name);
  if (name) errors.name = name;

  const email = validateEmail(input.email);
  if (email) errors.email = email;

  return errors;
}

export function validateRegister(input: RegisterInput): FieldErrors<RegisterInput> {
  const errors: FieldErrors<RegisterInput> = validateProfile(input);

  if (!input.password) {
    errors.password = "Informe uma senha.";
  } else if (input.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `A senha deve ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  } else if (input.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `A senha deve ter no máximo ${PASSWORD_MAX_LENGTH} caracteres.`;
  }

  return errors;
}
