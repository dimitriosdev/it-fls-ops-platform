import { InventoryOrderStatus } from "@/src/generated/prisma/enums";
import InventoryOrderCard, { type InventoryOrderView } from "./InventoryOrderCard";

export default function InventoryOrdersList({
  orders,
  isAdmin,
  lang,
}: {
  orders: InventoryOrderView[];
  isAdmin: boolean;
  lang: "de" | "en";
}) {
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const hasPending = orders.some(
    (order) => order.status === InventoryOrderStatus.PENDING,
  );
  const pendingCount = orders.filter(
    (order) => order.status === InventoryOrderStatus.PENDING,
  ).length;

  return (
    <section className="inventory-orders-section">
      <div className="inventory-orders-heading">
        <div>
          <h2>
            {isAdmin
              ? t("Bestellanfragen", "Order requests")
              : t("Meine Anfragen", "My requests")}
          </h2>
          <p className="sub">
            {isAdmin && hasPending
              ? t(
                  "Ausstehende Anfragen benötigen eine Entscheidung.",
                  "Pending requests need a decision.",
                )
              : t(
                  "Status und Rückmeldung zu den Anfragen.",
                  "Status and feedback for your requests.",
                )}
          </p>
        </div>
        {isAdmin && hasPending && (
          <span className="inventory-pending-count">
            {pendingCount} {t("ausstehend", "pending")}
          </span>
        )}
      </div>
      {orders.length === 0 ? (
        <div className="empty">
          {t("Noch keine Anfragen vorhanden.", "No requests yet.")}
        </div>
      ) : (
        <div className="inventory-orders">
          {orders.map((order) => (
            <InventoryOrderCard
              key={order.id}
              order={order}
              isAdmin={isAdmin}
              lang={lang}
            />
          ))}
        </div>
      )}
    </section>
  );
}
