-- DropIndex
DROP INDEX "Message_externalId_idx";

-- CreateIndex
CREATE UNIQUE INDEX "Message_organizationId_externalId_key" ON "Message"("organizationId", "externalId");

