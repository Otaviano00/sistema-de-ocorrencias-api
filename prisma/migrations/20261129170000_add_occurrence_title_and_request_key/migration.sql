ALTER TABLE "occurrences"
ADD COLUMN "request_key" TEXT;

CREATE UNIQUE INDEX "occurrences_created_by_request_key_key"
ON "occurrences"("created_by", "request_key");
