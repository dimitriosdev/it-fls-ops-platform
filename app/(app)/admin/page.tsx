import { UserRole } from "@/src/generated/prisma/enums";
import { requireAdmin } from "@/src/lib/auth/authorization";
import { getLang, pick } from "@/src/lib/i18n";
import { prisma } from "@/src/lib/prisma";
import PageHead from "../_components/PageHead";
import AutoFilterForm from "../_components/AutoFilterForm";
import { changeRoleAction, setActiveAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    ok?: string;
    error?: string;
    q?: string | string[];
  }>;
}) {
  const admin = await requireAdmin();
  const lang = await getLang();
  const t = (de: string, en: string) => pick(lang, de, en);
  const sp = await searchParams;
  const query = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 100) ?? "";
  const users = await prisma.user.findMany({
    where: query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  return (
    <main className="content admin-settings">
      <PageHead
        title={t("Einstellungen", "Settings")}
        sub={t("Benutzer verwalten.", "Manage users.")}
      />
      {sp.ok && <div className="notice">{t("Gespeichert.", "Saved.")}</div>}
      {sp.error && (
        <div className="notice" role="alert">
          {sp.error}
        </div>
      )}

      <div className="card admin-users-card">
        <div className="admin-users-toolbar">
          <h3>
            {t("Benutzer", "Users")} <span>{users.length}</span>
          </h3>
          <AutoFilterForm className="filters admin-user-search">
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder={t("Name oder E-Mail suchen …", "Search name or email …")}
              aria-label={t("Benutzer suchen", "Search users")}
            />
          </AutoFilterForm>
        </div>
        <div className="tablewrap admin-users">
          <table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">E-Mail</th>
                <th scope="col">{t("Rolle", "Role")}</th>
                <th scope="col">{t("Aktiv", "Active")}</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="sub">
                    {t("Keine Benutzer gefunden.", "No users found.")}
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <span className="admin-user-label">Name</span>
                      <span className="admin-user-name">
                        <span
                          className={`admin-user-status ${u.isActive ? "is-active" : ""}`}
                          role="img"
                          aria-label={
                            u.isActive ? t("Aktiv", "Active") : t("Inaktiv", "Inactive")
                          }
                        />
                        {u.name}
                      </span>
                    </td>
                    <td>
                      <span className="admin-user-label">E-Mail</span>
                      <span title={u.email}>
                        <span aria-hidden="true">{u.email.replace(/@.*/, "@")}</span>
                        <span className="admin-user-email-full">{u.email}</span>
                      </span>
                    </td>
                    <td>
                      <span className="admin-user-label">{t("Rolle", "Role")}</span>
                      <form action={changeRoleAction} className="admin-user-role">
                        <input type="hidden" name="userId" value={u.id} />
                        <input type="hidden" name="q" value={query} />
                        <select
                          name="role"
                          defaultValue={u.role}
                          aria-label={t(`Rolle für ${u.name}`, `Role for ${u.name}`)}
                        >
                          {Object.values(UserRole).map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </select>
                        <button
                          className="btn admin-user-save"
                          type="submit"
                          aria-label={t(
                            `Rolle für ${u.name} speichern`,
                            `Save role for ${u.name}`,
                          )}
                        >
                          OK
                        </button>
                      </form>
                    </td>
                    <td>
                      <span className="admin-user-label">{t("Aktiv", "Active")}</span>
                      <form action={setActiveAction}>
                        <input type="hidden" name="userId" value={u.id} />
                        <input type="hidden" name="q" value={query} />
                        <input
                          type="hidden"
                          name="isActive"
                          value={String(!u.isActive)}
                        />
                        <button
                          className={`btn admin-user-toggle ${u.isActive ? "" : "is-inactive"}`}
                          type="submit"
                          disabled={u.id === admin.id}
                        >
                          {u.isActive
                            ? t("Deaktivieren", "Disable")
                            : t("Aktivieren", "Enable")}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
