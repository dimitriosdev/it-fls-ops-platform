"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import {
  changeUserRole,
  createUser,
  setUserActive,
  type ActionResult,
} from "@/src/server/users";

function finish(result: ActionResult, formData?: FormData): never {
  revalidatePath("/admin");
  const query = formData?.get("q");
  const params = new URLSearchParams();
  if (typeof query === "string" && query.trim()) {
    params.set("q", query.trim().slice(0, 100));
  }
  params.set(result.ok ? "ok" : "error", result.ok ? "1" : result.error);
  redirect(`/admin${params.size ? `?${params.toString()}` : ""}`);
}

export async function createUserAction(formData: FormData): Promise<void> {
  finish(
    await createUser({
      name: formData.get("name"),
      email: formData.get("email"),
      role: formData.get("role"),
    }),
    formData,
  );
}

export async function changeRoleAction(formData: FormData): Promise<void> {
  finish(
    await changeUserRole({ userId: formData.get("userId"), role: formData.get("role") }),
    formData,
  );
}

export async function setActiveAction(formData: FormData): Promise<void> {
  finish(
    await setUserActive({
      userId: formData.get("userId"),
      isActive: formData.get("isActive") === "true",
    }),
    formData,
  );
}

const nameSchema = z.string().trim().min(1).max(80);
const lookupKindSchema = z.enum(["workplace", "category"]);

export async function addLookupAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const name = nameSchema.safeParse(formData.get("name"));
  const kind = lookupKindSchema.safeParse(formData.get("kind"));
  if (!name.success) finish({ ok: false, error: "Invalid name." }, formData);
  if (!kind.success) finish({ ok: false, error: "Invalid lookup type." }, formData);
  const data = { name: name.data! };
  if (kind.data === "workplace") {
    await prisma.workplace.upsert({
      where: { name: data.name },
      update: { isActive: true },
      create: data,
    });
  } else {
    await prisma.category.upsert({
      where: { name: data.name },
      update: { isActive: true },
      create: data,
    });
  }
  finish({ ok: true }, formData);
}
