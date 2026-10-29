import { prisma, pool } from "./client";

async function main() {
  const result = await prisma.$queryRaw`SELECT NOW()`;

  console.log("Database connection successful!");
  console.log(result);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
    console.log("Database connection closed.");
  });