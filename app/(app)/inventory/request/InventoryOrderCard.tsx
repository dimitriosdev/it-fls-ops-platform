import { InventoryOrderStatus } from "@/src/generated/prisma/enums";
import { reviewInventoryOrder } from "../actions";

export type InventoryOrderView = {
  id: string;
  itemName: string;
  status: InventoryOrderStatus;
  createdAt: Date;
  quantity: number;
  businessReason: string;
  notes: string | null;
  reviewComment: string | null;
  requester: { name: string; email: string };
  reviewedBy: { name: string } | null;
};

function orderStatusLabel(status: InventoryOrderStatus, lang: "de" | "en") {
  const labels: Record<InventoryOrderStatus, { de: string; en: string }> = {
    PENDING: { de: "Ausstehend", en: "Pending" },
    APPROVED: { de: "Genehmigt", en: "Approved" },
    REJECTED: { de: "Abgelehnt", en: "Rejected" },
  };
  return labels[status][lang];
}

export default function InventoryOrderCard({
  order,
  isAdmin,
  lang,
}: {
  order: InventoryOrderView;
  isAdmin: boolean;
  lang: "de" | "en";
}) {
  const t = (de: string, en: string) => (lang === "en" ? en : de);

  return (
    <article className="card inventory-order">
      <div className="inventory-order-header">
        <div>
          <span className="inventory-order-item">{order.itemName}</span>
          <span className={`inventory-order-status ${order.status.toLowerCase()}`}>
            {orderStatusLabel(order.status, lang)}
          </span>
        </div>
        <time dateTime={order.createdAt.toISOString()}>
          {order.createdAt.toLocaleDateString(lang === "de" ? "de-CH" : "en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </time>
      </div>
      {isAdmin && (
        <p className="inventory-order-requester">
          {order.requester.name} · {order.requester.email}
        </p>
      )}
      <dl className="inventory-order-facts">
        <div>
          <dt>{t("Menge", "Quantity")}</dt>
          <dd>{order.quantity}</dd>
        </div>
        <div>
          <dt>{t("Geschäftlicher Grund", "Business reason")}</dt>
          <dd>{order.businessReason}</dd>
        </div>
        {order.notes && (
          <div>
            <dt>{t("Hinweise", "Notes")}</dt>
            <dd>{order.notes}</dd>
          </div>
        )}
        {order.reviewComment && (
          <div>
            <dt>{t("Admin-Rückmeldung", "Admin feedback")}</dt>
            <dd>{order.reviewComment}</dd>
          </div>
        )}
      </dl>
      {order.reviewedBy && (
        <p className="inventory-reviewer">
          {t("Geprüft von", "Reviewed by")} {order.reviewedBy.name}
        </p>
      )}
      {isAdmin && order.status === InventoryOrderStatus.PENDING && (
        <form action={reviewInventoryOrder} className="inventory-review-form">
          <input type="hidden" name="orderId" value={order.id} />
          <textarea
            name="reviewComment"
            aria-label={t(
              "Kommentar zur Entscheidung (optional)",
              "Decision comment (optional)",
            )}
            placeholder={t("Kommentar (optional)", "Comment (optional)")}
            maxLength={2000}
            rows={2}
          />
          <div>
            <button
              className="btn primary"
              name="decision"
              value="APPROVED"
              type="submit"
            >
              {t("Genehmigen", "Approve")}
            </button>
            <button className="btn" name="decision" value="REJECTED" type="submit">
              {t("Ablehnen", "Reject")}
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
