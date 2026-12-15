// Adds sample contestants for local development: npm run db:seed
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const sample = {
  MR: ["Chinedu Okafor", "Tunde Adebayo", "Emeka Nwosu", "Ibrahim Musa"],
  MISS: ["Adaeze Eze", "Funmilayo Bello", "Zainab Usman", "Chiamaka Obi"],
} as const;

async function main() {
  for (const category of ["MR", "MISS"] as const) {
    for (const [i, name] of sample[category].entries()) {
      await db.contestant.upsert({
        where: { category_number: { category, number: i + 1 } },
        update: {},
        create: { name, category, number: i + 1, bio: "Sample contestant. Edit me in the admin." },
      });
    }
  }
  await db.settings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, closesAt: new Date(Date.now() + 14 * 24 * 3600 * 1000) },
  });
  console.log("Seeded sample contestants.");
}

main().finally(() => db.$disconnect());
