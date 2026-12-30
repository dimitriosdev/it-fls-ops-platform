"use server";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NeonAuthServerApiError } from "@neon/auth/next/server";
import { z } from "zod";
import { isAllowedEmail } from "@/src/lib/auth/email-domain";
import { auth } from "@/src/lib/auth/server";

const RESEND_COOLDOWN_MS = 60_000;

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
const codeSchema = z.string().trim().min(1).max(32);

// These endpoints exist in the SDK's server proxy, but are missing from its types.
type OtpResult = Promise<{ error: NeonAuthServerApiError | null }>;
const emailOtp = auth.emailOtp as {
  sendVerificationOtp(input: { email: string; type: "sign-in" }): OtpResult;
};
const signIn = auth.signIn as typeof auth.signIn & {
  emailOtp(input: { email: string; otp: string }): OtpResult;
};

export type LoginState = {
  sentTo?: string;
  error?:
    | "invalid-email"
    | "not-allowed"
    | "send-failed"
    | "resend-cooldown"
    | "invalid-code"
    | "attempts-exceeded"
    | "rate-limited"
    | "sign-in-failed";
  cooldownUntil?: number;
};

function cooldownCookieName(email: string) {
  const emailHash = createHash("sha256").update(email).digest("hex");
  return `fls-otp-cooldown-${emailHash}`;
}

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (formData.get("intent") === "change-email") return {};

  const parsedEmail = emailSchema.safeParse(formData.get("email"));
  if (!parsedEmail.success) return { error: "invalid-email" };

  const email = parsedEmail.data;
  if (!isAllowedEmail(email)) return { error: "not-allowed" };

  const intent = formData.get("intent");
  if (intent === "send" || intent === "resend") {
    const cookieStore = await cookies();
    const cookieName = cooldownCookieName(email);
    const cooldownUntil = Number(cookieStore.get(cookieName)?.value);
    if (Number.isFinite(cooldownUntil) && cooldownUntil > Date.now()) {
      return { sentTo: email, error: "resend-cooldown", cooldownUntil };
    }

    const { error } = await emailOtp.sendVerificationOtp({
      email,
      type: "sign-in",
    });
    if (error) {
      console.error("Sending the sign-in code failed:", error);
      return intent === "resend"
        ? { sentTo: email, error: "send-failed" }
        : { error: "send-failed" };
    }
    const nextCooldownUntil = Date.now() + RESEND_COOLDOWN_MS;
    cookieStore.set(cookieName, String(nextCooldownUntil), {
      httpOnly: true,
      maxAge: 60,
      path: "/login",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return { sentTo: email, cooldownUntil: nextCooldownUntil };
  }

  if (intent !== "verify") return { error: "invalid-code" };

  const code = codeSchema.safeParse(formData.get("code"));
  if (!code.success) return { sentTo: email, error: "invalid-code" };

  const { error } = await signIn.emailOtp({ email, otp: code.data });
  if (error) {
    const message = error.message.trim().toLowerCase();
    const reason =
      message === "invalid otp"
        ? "invalid"
        : message === "otp expired"
          ? "expired"
          : message === "too many attempts"
            ? "attempts-exceeded"
            : "other";
    console.warn("Sign-in code rejected:", {
      status: error.status,
      code: error.code,
      reason,
    });
    if (reason === "invalid" || reason === "expired") {
      return { sentTo: email, error: "invalid-code" };
    }
    if (reason === "attempts-exceeded") {
      return { sentTo: email, error: "attempts-exceeded" };
    }
    if (error.status === 429) return { sentTo: email, error: "rate-limited" };
    return { sentTo: email, error: "sign-in-failed" };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  await auth.signOut();
  redirect("/login");
}
