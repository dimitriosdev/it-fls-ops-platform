import "dotenv/config";
import { UserRole } from "../src/generated/prisma/enums";
import { isAllowedEmail } from "../src/lib/auth/email-domain";
import { prisma } from "../src/lib/prisma";

async function seedInitialAdmin(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!email) {
    throw new Error("ADMIN_EMAIL must be set.");
  }

  if (!isAllowedEmail(email)) {
    throw new Error("ADMIN_EMAIL must use the @digitecgalaxus.ch domain.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { role: true, isActive: true },
  });

  if (existingUser) {
    if (existingUser.role !== UserRole.ADMIN || !existingUser.isActive) {
      throw new Error(
        "The configured admin email already belongs to a non-admin or inactive app user.",
      );
    }

    console.info("The initial admin profile already exists; no changes made.");
    return;
  }

  await prisma.user.create({
    data: {
      email,
      name: "Dimitrios Metozis",
      role: UserRole.ADMIN,
    },
  });

  console.info(`Created initial ADMIN user profile for ${email}.`);
}

async function main(): Promise<void> {
  try {
    await seedInitialAdmin();
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unknown error during admin seed.";
  console.error(`Initial admin seed failed: ${message}`);
  process.exitCode = 1;
});
