-- CreateTable
CREATE TABLE "occurrence_images" (
    "id" SERIAL NOT NULL,
    "occurrence_id" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "mime_type" TEXT NOT NULL,

    CONSTRAINT "occurrence_images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "occurrence_images_occurrence_id_key" ON "occurrence_images"("occurrence_id");

-- AddForeignKey
ALTER TABLE "occurrence_images" ADD CONSTRAINT "occurrence_images_occurrence_id_fkey" FOREIGN KEY ("occurrence_id") REFERENCES "occurrences"("id") ON DELETE CASCADE ON UPDATE CASCADE;
