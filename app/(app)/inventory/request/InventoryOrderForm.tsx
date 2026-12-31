import { INVENTORY_ITEMS } from "@/src/server/inventory-catalog";
import { createInventoryOrder } from "../actions";

export default function InventoryOrderForm({
  lang,
  selectedItem,
}: {
  lang: "de" | "en";
  selectedItem: string;
}) {
  const t = (de: string, en: string) => (lang === "en" ? en : de);

  return (
    <section className="card inventory-order-form-card">
      <h2>{t("Neue Anfrage", "New request")}</h2>
      <form action={createInventoryOrder} className="inventory-order-form">
        <label>
          {t("Artikel", "Item")}
          <select name="itemId" defaultValue={selectedItem} required>
            <option value="" disabled>
              {t("Artikel auswählen", "Select an item")}
            </option>
            {INVENTORY_ITEMS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {t("Bestand", "Stock")}: {item.stock}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("Menge", "Quantity")}
          <input
            name="quantity"
            type="number"
            min={1}
            max={500}
            defaultValue={1}
            required
          />
        </label>
        <label className="inventory-order-wide">
          {t("Geschäftlicher Grund", "Business reason")}
          <textarea name="businessReason" minLength={5} maxLength={2000} required />
        </label>
        <label className="inventory-order-wide">
          {t("Zusätzliche Hinweise (optional)", "Additional notes (optional)")}
          <textarea name="notes" maxLength={2000} rows={3} />
        </label>
        <div className="inventory-order-wide inventory-order-submit">
          <button className="btn primary" type="submit">
            {t("Anfrage zur Prüfung senden", "Submit for review")}
          </button>
        </div>
      </form>
    </section>
  );
}
