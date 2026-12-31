import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("ticket revisions follow committed ticket, child, and lookup writes by reporter", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      CREATE TABLE "Ticket" ("id" TEXT PRIMARY KEY, "reporterId" TEXT NOT NULL, "categoryId" TEXT, "workplaceId" TEXT, "status" TEXT);
      CREATE TABLE "Attachment" ("id" TEXT PRIMARY KEY, "ticketId" TEXT NOT NULL);
      CREATE TABLE "TicketHistory" ("id" TEXT PRIMARY KEY, "ticketId" TEXT NOT NULL);
      CREATE TABLE "Category" ("id" TEXT PRIMARY KEY, "name" TEXT NOT NULL);
      CREATE TABLE "Workplace" ("id" TEXT PRIMARY KEY, "name" TEXT NOT NULL);
    `);
    await db.exec(
      await readFile(
        new URL(
          "../../prisma/migrations/20261231120000_ticket_live_revisions/migration.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const revisions = async () => {
      const { rows } = await db.query<{ scope: string; revision: string; token: string }>(
        `SELECT scope, revision::text, token::text FROM "TicketRevision" ORDER BY scope`,
      );
      return Object.fromEntries(rows.map((row) => [row.scope, row]));
    };

    await db.exec(`
      INSERT INTO "Category" VALUES ('category', 'Old');
      INSERT INTO "Workplace" VALUES ('workplace', 'Place');
      INSERT INTO "Ticket" VALUES ('one', 'alice', 'category', 'workplace', 'NEW');
      INSERT INTO "Ticket" VALUES ('two', 'bob', NULL, NULL, 'NEW');
    `);
    const initial = await revisions();
    assert.equal(initial["reporter:alice"].revision, "1");
    assert.equal(initial["reporter:bob"].revision, "1");
    assert.equal(initial.staff.revision, "2");

    await db.exec(`
      UPDATE "Ticket" SET status = 'RESOLVED' WHERE id = 'one';
      INSERT INTO "Attachment" VALUES ('attachment', 'one');
      INSERT INTO "TicketHistory" VALUES ('history', 'one');
      UPDATE "Category" SET name = 'New' WHERE id = 'category';
    `);
    const changed = await revisions();
    assert.equal(changed["reporter:alice"].revision, "5");
    assert.equal(changed.staff.revision, "6");
    assert.deepEqual(changed["reporter:bob"], initial["reporter:bob"]);
    assert.notEqual(changed["reporter:alice"].token, initial["reporter:alice"].token);

    await db.exec(
      `BEGIN; UPDATE "Ticket" SET status = 'CLOSED' WHERE id = 'one'; ROLLBACK;`,
    );
    assert.deepEqual(await revisions(), changed);

    await db.exec(`UPDATE "Ticket" SET "reporterId" = 'bob' WHERE id = 'one'`);
    const reassigned = await revisions();
    assert.equal(reassigned["reporter:alice"].revision, "6");
    assert.equal(reassigned["reporter:bob"].revision, "2");
    await db.exec(
      `DELETE FROM "Attachment" WHERE id = 'attachment'; DELETE FROM "Ticket" WHERE id = 'one'`,
    );
    const deleted = await revisions();
    assert.equal(deleted["reporter:bob"].revision, "4");
    assert.deepEqual(deleted["reporter:alice"], reassigned["reporter:alice"]);

    await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        db.query(`UPDATE "Ticket" SET status = $1 WHERE id = 'two'`, [`status-${index}`]),
      ),
    );
    const concurrent = await revisions();
    assert.equal(concurrent["reporter:bob"].revision, "14");
    assert.equal(
      BigInt(concurrent.staff.revision) - BigInt(deleted.staff.revision),
      BigInt(10),
    );
  } finally {
    await db.close();
  }
});
