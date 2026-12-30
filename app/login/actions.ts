"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/src/lib/auth/server";
import { prisma } from "@/src/lib/prisma";

const schema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(128),
});

export type LoginState = {
  error?: "invalid-input" | "invalid-credentials" | "email-not-verified";
};

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "invalid-input" };
  }

  const { email, password } = parsed.data;
  const profile = await prisma.user.findUnique({
    where: { email },
    select: { isActive: true },
  });
  if (!profile?.isActive) {
    return { error: "invalid-credentials" };
  }

  const { error } = await auth.signIn.email({ email, password });
  if (error) {
    return {
      error:
        error.code === "email_not_confirmed"
          ? "email-not-verified"
          : "invalid-credentials",
    };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  await auth.signOut();
  redirect("/login");
}
