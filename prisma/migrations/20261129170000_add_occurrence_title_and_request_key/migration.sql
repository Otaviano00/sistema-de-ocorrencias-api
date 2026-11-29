ALTER TABLE "occurrences"
ADD COLUMN "title" TEXT NOT NULL DEFAULT 'Ocorrência',
ADD COLUMN "request_key" TEXT;

CREATE UNIQUE INDEX "occurrences_created_by_request_key_key"
ON "occurrences"("created_by", "request_key");
