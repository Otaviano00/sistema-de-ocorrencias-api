-- Add occurrence title and separate validation flag. Existing rows receive
-- deterministic compatibility values and the validation flag defaults false.
ALTER TABLE "occurrences"
ADD COLUMN "title" TEXT,
ADD COLUMN "validated" BOOLEAN NOT NULL DEFAULT false;

UPDATE "occurrences"
SET "title" = CONCAT('Ocorrência #', "id")
WHERE "title" IS NULL OR BTRIM("title") = '';

ALTER TABLE "occurrences"
ALTER COLUMN "title" SET NOT NULL;
