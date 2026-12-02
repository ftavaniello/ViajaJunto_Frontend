import { describe, expect, it } from "vitest";
import { validateLogin, validateProfile, validateRegister } from "@/lib/auth/validation";

const validRegister = { name: "Ana Souza", email: "ana@example.com", password: "viaja-junto-2026" };

describe("validateLogin", () => {
  it("accepts an email and a password", () => {
    expect(validateLogin({ email: "ana@example.com", password: "x" })).toEqual({});
  });

  it("asks for both fields when empty", () => {
    expect(validateLogin({ email: "  ", password: "" })).toEqual({
      email: "Informe seu e-mail.",
      password: "Informe sua senha.",
    });
  });

  it("rejects a malformed email", () => {
    expect(validateLogin({ email: "ana@", password: "x" }).email).toBe("Informe um e-mail válido.");
  });

  it("ignores spaces around the email", () => {
    expect(validateLogin({ email: " ana@example.com ", password: "x" })).toEqual({});
  });

  it("rejects passwords over 72 characters", () => {
    expect(validateLogin({ email: "ana@example.com", password: "a".repeat(73) }).password).toMatch(/no máximo 72/);
  });
});

describe("validateRegister", () => {
  it("accepts valid data", () => {
    expect(validateRegister(validRegister)).toEqual({});
  });

  it("asks for every field when empty", () => {
    expect(validateRegister({ name: " ", email: "", password: "" })).toEqual({
      name: "Informe seu nome.",
      email: "Informe seu e-mail.",
      password: "Informe uma senha.",
    });
  });

  it.each([
    ["A", /pelo menos 2/],
    ["a".repeat(81), /no máximo 80/],
  ])("enforces the name length for %j", (name, message) => {
    expect(validateRegister({ ...validRegister, name }).name).toMatch(message);
  });

  it("counts the name without surrounding spaces", () => {
    expect(validateRegister({ ...validRegister, name: " A " }).name).toMatch(/pelo menos 2/);
  });

  it.each([
    ["1234567", /pelo menos 8/],
    ["a".repeat(73), /no máximo 72/],
  ])("enforces the password length for a %#", (password, message) => {
    expect(validateRegister({ ...validRegister, password }).password).toMatch(message);
  });

  it("accepts passwords at the limits", () => {
    expect(validateRegister({ ...validRegister, password: "a".repeat(8) })).toEqual({});
    expect(validateRegister({ ...validRegister, password: "a".repeat(72) })).toEqual({});
  });

  it("rejects emails over 254 characters", () => {
    const email = `${"a".repeat(250)}@x.com`;
    expect(validateRegister({ ...validRegister, email }).email).toMatch(/no máximo 254/);
  });
});

describe("validateProfile", () => {
  it("accepts a name and an email", () => {
    expect(validateProfile({ name: "Ana Souza", email: "ana@example.com" })).toEqual({});
  });

  it("uses the same rules as the sign-up", () => {
    expect(validateProfile({ name: " ", email: "" })).toEqual({
      name: "Informe seu nome.",
      email: "Informe seu e-mail.",
    });
    expect(validateProfile({ name: "A", email: "ana@" })).toEqual({
      name: "O nome deve ter pelo menos 2 caracteres.",
      email: "Informe um e-mail válido.",
    });
    expect(validateProfile({ name: "a".repeat(81), email: "ana@example.com" }).name).toMatch(/no máximo 80/);
  });
});
