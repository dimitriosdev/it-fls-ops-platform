CREATE TYPE "TicketImpact" AS ENUM ('SLOWED', 'BLOCKED');

ALTER TABLE "Ticket" ADD COLUMN "impact" "TicketImpact";
