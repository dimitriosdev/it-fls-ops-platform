"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({ lang }: { lang: "de" | "en" }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const [now, setNow] = useState(() => Date.now());
  const [cooldownNotice, setCooldownNotice] = useState<string | null>(null);
  const resendLocked = useRef(false);
  const noticeTimeout = useRef<number | null>(null);
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const cooldownActive = Boolean(state.cooldownUntil && now < state.cooldownUntil);
  const waitMessage = t(
    "Bitte warte 60 Sekunden, bevor du einen neuen Code anforderst.",
    "Please wait 60 seconds before requesting another code.",
  );
  const visibleCooldownNotice =
    cooldownNotice ??
    (state.error === "resend-cooldown" && cooldownActive ? waitMessage : null);
  const errorMessage =
    state.error === "invalid-email"
      ? t("Bitte gib eine gültige E-Mail-Adresse ein.", "Enter a valid email address.")
      : state.error === "not-allowed"
        ? t(
            "Bitte verwende deine @digitecgalaxus.ch-Adresse.",
            "Use your @digitecgalaxus.ch address.",
          )
        : state.error === "send-failed"
          ? t(
              "Der Code konnte nicht gesendet werden. Bitte versuche es erneut.",
              "The code could not be sent. Please try again.",
            )
          : state.error === "resend-cooldown"
            ? null
            : state.error === "invalid-code"
              ? t(
                  "Der Code ist ungültig oder abgelaufen. Bitte versuche es erneut oder fordere einen neuen Code an.",
                  "The code is invalid or has expired. Try again or request a new code.",
                )
              : state.error === "attempts-exceeded"
                ? t(
                    "Zu viele Versuche. Bitte fordere einen neuen Code an.",
                    "Too many attempts. Please request a new code.",
                  )
                : state.error === "rate-limited"
                  ? t(
                      "Zu viele Anfragen. Bitte warte etwas und versuche es erneut.",
                      "Too many requests. Please wait and try again.",
                    )
                  : state.error === "sign-in-failed"
                    ? t(
                        "Die Anmeldung ist fehlgeschlagen. Bitte versuche es erneut.",
                        "Sign-in failed. Please try again.",
                      )
                    : null;

  useEffect(() => {
    if (!state.cooldownUntil) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [state.cooldownUntil]);

  useEffect(() => {
    if (!pending) resendLocked.current = false;
  }, [pending]);

  useEffect(
    () => () => {
      if (noticeTimeout.current) window.clearTimeout(noticeTimeout.current);
    },
    [],
  );

  function showCooldownNotice() {
    setCooldownNotice(waitMessage);
    if (noticeTimeout.current) window.clearTimeout(noticeTimeout.current);
    noticeTimeout.current = window.setTimeout(() => setCooldownNotice(null), 3000);
  }

  return (
    <form action={action}>
      {state.sentTo ? (
        <>
          <p role="status">
            {t(
              `Falls die Adresse berechtigt ist, wurde ein Code an ${state.sentTo} gesendet.`,
              `If the address is eligible, a code has been sent to ${state.sentTo}.`,
            )}
          </p>
          <input type="hidden" name="email" value={state.sentTo} />
          <label>
            {t("Anmeldecode", "Sign-in code")}
            <input
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
          </label>
        </>
      ) : (
        <label>
          {t("E-Mail", "Email")}
          <input name="email" type="email" autoComplete="email" required />
        </label>
      )}
      {errorMessage ? (
        <p className="auth-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
      {visibleCooldownNotice ? (
        <p className="auth-notice" role="status">
          {visibleCooldownNotice}
        </p>
      ) : null}
      <button
        className="auth-btn"
        type="submit"
        name="intent"
        value={state.sentTo ? "verify" : "send"}
        disabled={pending}
      >
        {pending
          ? t("Bitte warten …", "Please wait …")
          : state.sentTo
            ? t("Anmelden", "Sign in")
            : t("Code senden", "Send code")}
      </button>
      {state.sentTo ? (
        <>
          <button
            className="auth-link"
            type="submit"
            name="intent"
            value="resend"
            formNoValidate
            aria-disabled={pending || cooldownActive}
            onClick={(event) => {
              if (pending || cooldownActive || resendLocked.current) {
                event.preventDefault();
                showCooldownNotice();
                return;
              }
              resendLocked.current = true;
              setCooldownNotice(null);
            }}
          >
            {t("Neuen Code senden", "Send a new code")}
          </button>
          <button
            className="auth-link"
            type="submit"
            name="intent"
            value="change-email"
            formNoValidate
            disabled={pending}
          >
            {t("Andere E-Mail-Adresse verwenden", "Use a different email")}
          </button>
        </>
      ) : null}
    </form>
  );
}
