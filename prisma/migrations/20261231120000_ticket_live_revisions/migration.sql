CREATE TABLE "TicketRevision" (
    "scope" TEXT NOT NULL,
    "revision" BIGINT NOT NULL DEFAULT 0,
    "token" UUID NOT NULL DEFAULT gen_random_uuid(),
    CONSTRAINT "TicketRevision_pkey" PRIMARY KEY ("scope")
);

CREATE FUNCTION bump_ticket_revision(reporter_id TEXT) RETURNS VOID AS $$
BEGIN
    INSERT INTO "TicketRevision" ("scope", "revision")
    VALUES ('staff', 1)
    ON CONFLICT ("scope") DO UPDATE
    SET "revision" = "TicketRevision"."revision" + 1, "token" = gen_random_uuid();

    IF reporter_id IS NOT NULL THEN
        INSERT INTO "TicketRevision" ("scope", "revision")
        VALUES ('reporter:' || reporter_id, 1)
        ON CONFLICT ("scope") DO UPDATE
        SET "revision" = "TicketRevision"."revision" + 1, "token" = gen_random_uuid();
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION ticket_revision_changed() RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM bump_ticket_revision(OLD."reporterId");
        RETURN OLD;
    END IF;
    PERFORM bump_ticket_revision(NEW."reporterId");
    IF TG_OP = 'UPDATE' AND OLD."reporterId" IS DISTINCT FROM NEW."reporterId" THEN
        PERFORM bump_ticket_revision(OLD."reporterId");
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ticket_revision_changed
AFTER INSERT OR UPDATE OR DELETE ON "Ticket"
FOR EACH ROW EXECUTE FUNCTION ticket_revision_changed();

CREATE FUNCTION ticket_child_revision_changed() RETURNS TRIGGER AS $$
DECLARE
    reporter_id TEXT;
    ticket_id TEXT;
BEGIN
    IF TG_OP = 'DELETE' THEN
        ticket_id := OLD."ticketId";
    ELSE
        ticket_id := NEW."ticketId";
    END IF;
    SELECT "reporterId" INTO reporter_id FROM "Ticket" WHERE "id" = ticket_id;
    IF reporter_id IS NOT NULL THEN
        PERFORM bump_ticket_revision(reporter_id);
    END IF;
    IF TG_OP = 'UPDATE' AND OLD."ticketId" IS DISTINCT FROM NEW."ticketId" THEN
        SELECT "reporterId" INTO reporter_id FROM "Ticket" WHERE "id" = OLD."ticketId";
        IF reporter_id IS NOT NULL THEN
            PERFORM bump_ticket_revision(reporter_id);
        END IF;
    END IF;
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER attachment_revision_changed
AFTER INSERT OR UPDATE OR DELETE ON "Attachment"
FOR EACH ROW EXECUTE FUNCTION ticket_child_revision_changed();

CREATE TRIGGER history_revision_changed
AFTER INSERT OR UPDATE OR DELETE ON "TicketHistory"
FOR EACH ROW EXECUTE FUNCTION ticket_child_revision_changed();

CREATE FUNCTION ticket_lookup_name_changed() RETURNS TRIGGER AS $$
DECLARE
    reporter_id TEXT;
BEGIN
    IF OLD."name" IS DISTINCT FROM NEW."name" THEN
        FOR reporter_id IN
            SELECT DISTINCT t."reporterId" FROM "Ticket" t
            WHERE (TG_TABLE_NAME = 'Category' AND t."categoryId" = NEW."id")
               OR (TG_TABLE_NAME = 'Workplace' AND t."workplaceId" = NEW."id")
            ORDER BY t."reporterId"
        LOOP
            PERFORM bump_ticket_revision(reporter_id);
        END LOOP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER category_name_revision_changed
AFTER UPDATE OF "name" ON "Category"
FOR EACH ROW EXECUTE FUNCTION ticket_lookup_name_changed();

CREATE TRIGGER workplace_name_revision_changed
AFTER UPDATE OF "name" ON "Workplace"
FOR EACH ROW EXECUTE FUNCTION ticket_lookup_name_changed();
