"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({ lang }: { lang: "de" | "en" }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const errorMessage =
    state.error === "email-not-verified"
      ? t(
          "Deine E-Mail-Adresse wurde noch nicht bestätigt. Bitte prüfe dein Postfach.",
          "Your email address has not been verified yet. Check your inbox for a verification link.",
        )
      : state.error === "invalid-input"
        ? t(
            "Bitte gib eine gültige E-Mail-Adresse und ein Passwort ein.",
            "Enter a valid email and password.",
          )
        : state.error === "invalid-credentials"
          ? t("Ungültige E-Mail-Adresse oder Passwort.", "Invalid email or password.")
          : null;

  return (
    <form action={action}>
      <label>
        {t("E-Mail", "Email")}
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        {t("Passwort", "Password")}
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {errorMessage ? (
        <p className="auth-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
      <button className="auth-btn" type="submit" disabled={pending}>
        {pending
          ? t("Anmeldung …", "Signing in …")
          : t("Als Mitarbeiter anmelden", "Sign in as employee")}
      </button>
    </form>
  );
}
