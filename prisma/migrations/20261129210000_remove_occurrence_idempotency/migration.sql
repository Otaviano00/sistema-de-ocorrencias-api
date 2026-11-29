DROP INDEX "occurrences_created_by_request_key_key";

ALTER TABLE "occurrences"
DROP COLUMN "request_key";
