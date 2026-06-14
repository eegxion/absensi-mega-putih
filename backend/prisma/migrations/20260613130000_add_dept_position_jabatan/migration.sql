-- Add jabatan column to Member
ALTER TABLE "Member" ADD COLUMN "jabatan" TEXT;

-- Create Department table
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Department_name_key" ON "Department"("name");

-- Create Position table
CREATE TABLE "Position" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Position_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Position_name_key" ON "Position"("name");

-- Seed default departments
INSERT INTO "Department" ("id", "name", "createdAt") VALUES
  (gen_random_uuid(), 'Cybersecurity', NOW()),
  (gen_random_uuid(), 'Software Engineering', NOW()),
  (gen_random_uuid(), 'Network', NOW()),
  (gen_random_uuid(), 'IT Infrastructure', NOW()),
  (gen_random_uuid(), 'Digital Forensics', NOW())
ON CONFLICT ("name") DO NOTHING;

-- Seed default positions
INSERT INTO "Position" ("id", "name", "createdAt") VALUES
  (gen_random_uuid(), 'Ketua', NOW()),
  (gen_random_uuid(), 'Wakil Ketua', NOW()),
  (gen_random_uuid(), 'Sekretaris', NOW()),
  (gen_random_uuid(), 'Bendahara', NOW()),
  (gen_random_uuid(), 'Koordinator', NOW()),
  (gen_random_uuid(), 'Anggota', NOW())
ON CONFLICT ("name") DO NOTHING;
