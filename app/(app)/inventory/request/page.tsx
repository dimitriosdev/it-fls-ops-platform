import Link from "next/link";
import { UserRole } from "@/src/generated/prisma/enums";
import { requireSupporter } from "@/src/lib/auth/authorization";
import { getLang, pick } from "@/src/lib/i18n";
import { prisma } from "@/src/lib/prisma";
import { INVENTORY_ITEMS } from "@/src/server/inventory-catalog";
import PageHead from "../../_components/PageHead";
import InventoryOrderForm from "./InventoryOrderForm";
import InventoryOrdersList from "./InventoryOrdersList";

export const dynamic = "force-dynamic";

type SearchParams = {
  item?: string;
  submitted?: string;
  reviewed?: string;
  error?: string;
};

export default async function InventoryRequestPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireSupporter();
  const lang = await getLang();
  const t = (de: string, en: string) => pick(lang, de, en);
  const params = await searchParams;
  const isAdmin = user.role === UserRole.ADMIN;
  const selectedItem =
    params.item && INVENTORY_ITEMS.some((item) => item.id === params.item)
      ? params.item
      : "";
  const orders = await prisma.inventoryOrder.findMany({
    where: isAdmin ? undefined : { requesterId: user.id },
    include: {
      requester: { select: { name: true, email: true } },
      reviewedBy: { select: { name: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return (
    <main className="content inventory-request-page">
      <PageHead
        title={t("Bestellung anfragen", "Request an order")}
        sub={t(
          "Deine Anfrage wird vor der Bestellung von einem Admin geprüft.",
          "An admin reviews your request before an order is placed.",
        )}
        back={{ href: "/inventory", label: t("Inventar", "Inventory") }}
      />
      {params.submitted && (
        <div className="notice" role="status">
          {t(
            "Anfrage gesendet. Ein Admin wird sie prüfen.",
            "Request submitted. An admin will review it.",
          )}
        </div>
      )}
      {params.reviewed && (
        <div className="notice" role="status">
          {t("Entscheidung gespeichert.", "Review decision saved.")}
        </div>
      )}
      {params.error && (
        <div className="notice" role="alert">
          {params.error === "item"
            ? t("Artikel nicht gefunden.", "Item not found.")
            : params.error === "reviewed"
              ? t(
                  "Diese Anfrage wurde bereits geprüft.",
                  "This request was already reviewed.",
                )
              : t("Bitte prüfe deine Eingaben.", "Please check your entries.")}
        </div>
      )}

      <InventoryOrderForm lang={lang} selectedItem={selectedItem} />
      <InventoryOrdersList orders={orders} isAdmin={isAdmin} lang={lang} />
      <div className="inventory-back-link">
        <Link href="/inventory">{t("Zurück zum Inventar", "Back to inventory")}</Link>
      </div>
    </main>
  );
}
