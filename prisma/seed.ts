import { PrismaClient } from "@prisma/client";
import { seed } from "../lib/seed";
const db = new PrismaClient();
db.$transaction(
  seed().map((row) =>
    db.diagnosis.upsert({ where: { id: row.id }, create: row, update: row }),
  ),
).finally(() => db.$disconnect());
