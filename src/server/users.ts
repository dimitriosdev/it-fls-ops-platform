"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { UserRole } from "@/src/generated/prisma/enums";
import { requireAdmin } from "@/src/lib/auth/authorization";
import { isAllowedEmail } from "@/src/lib/auth/email-domain";
import { prisma } from "@/src/lib/prisma";

export type ActionResult = { ok: true } | { ok: false; error: string };

const email = z.string().trim().toLowerCase().pipe(z.email());
const role = z.enum([UserRole.ADMIN, UserRole.SUPPORTER, UserRole.REPORTER]);
const userId = z.string().min(1);

const createUserSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email,
  role,
});
const changeRoleSchema = z.object({ userId, role });
const setActiveSchema = z.object({ userId, isActive: z.boolean() });

function fail(error: string): ActionResult {
  return { ok: false, error };
}

export async function createUser(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid input.");
  const data = parsed.data;
  if (!isAllowedEmail(data.email)) {
    return fail(
      "Only @digitecgalaxus.ch email addresses or dmetozis@gmail.com are allowed.",
    );
  }

  if (
    await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } })
  ) {
    return fail("A user with this email already exists.");
  }

  // Neon Auth creates its own account when the person first uses a magic link.
  await prisma.user.create({
    data: { email: data.email, name: data.name, role: data.role },
  });
  revalidatePath("/admin");
  return { ok: true };
}

export async function changeUserRole(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = changeRoleSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid input.");
  const { userId: id, role: newRole } = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id },
      select: { role: true, isActive: true },
    });
    if (!target) return fail("User not found.");

    if (
      target.role === UserRole.ADMIN &&
      target.isActive &&
      newRole !== UserRole.ADMIN &&
      (await tx.user.count({
        where: { role: UserRole.ADMIN, isActive: true, id: { not: id } },
      })) === 0
    ) {
      return fail("You cannot remove the last active admin.");
    }

    await tx.user.update({ where: { id }, data: { role: newRole } });
    return { ok: true } as const;
  });
  if (!result.ok) return result;
  revalidatePath("/admin");
  return { ok: true };
}

export async function setUserActive(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = setActiveSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid input.");
  const { userId: id, isActive } = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    if (!isActive) {
      const target = await tx.user.findUnique({
        where: { id },
        select: { role: true, isActive: true },
      });
      if (!target) return fail("User not found.");
      if (target.role === UserRole.ADMIN && target.isActive) {
        if (id === admin.id) return fail("You cannot disable your own account.");
        if (
          (await tx.user.count({
            where: { role: UserRole.ADMIN, isActive: true, id: { not: id } },
          })) === 0
        ) {
          return fail("You cannot disable the last active admin.");
        }
      }
    }

    // getCurrentUser checks isActive on every request, so this ends open sessions.
    await tx.user.update({ where: { id }, data: { isActive } });
    return { ok: true } as const;
  });
  if (!result.ok) return result;

  revalidatePath("/admin");
  return { ok: true };
}
