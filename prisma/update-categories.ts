import "dotenv/config";
import { prisma } from "../src/lib/prisma";

const IT_DEVICE_CATEGORIES = [
  "Computer / PC",
  "Monitor",
  "Docking Station",
  "Keyboard",
  "Mouse",
  "A4 Printer",
  "Big Label Printer",
  "Small Label (DTIN)",
  "Document Scanner",
  "Zebra Scanner",
  "MDE",
  "ProGlove",
  "ProGlove Charger",
  "Network Switch",
  "Cables / Adapters",
  "Power / Charger",
  "Andon lights",
  "Other",
] as const;

async function main(): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const adon = await tx.category.findUnique({
      where: { name: "Adon lights" },
    });
    const andon = await tx.category.findUnique({
      where: { name: "Andon lights" },
    });

    if (adon && !andon) {
      await tx.category.update({
        where: { id: adon.id },
        data: { name: "Andon lights", isActive: true },
      });
    } else if (adon && andon) {
      await tx.ticket.updateMany({
        where: { categoryId: adon.id },
        data: { categoryId: andon.id },
      });
      await tx.category.update({
        where: { id: adon.id },
        data: { isActive: false },
      });
    }

    await tx.category.updateMany({
      where: { name: { notIn: [...IT_DEVICE_CATEGORIES] } },
      data: { isActive: false },
    });

    for (const name of IT_DEVICE_CATEGORIES) {
      await tx.category.upsert({
        where: { name },
        update: { isActive: true },
        create: { name, isActive: true },
      });
    }
  });

  const active = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { name: true },
  });

  console.log(
    JSON.stringify(
      active.map(({ name }) => name),
      null,
      2,
    ),
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
