import "dotenv/config";
import { prisma, pool } from "./index.js";

async function main() {
  console.log("Testing Neon connection...");

  const result = await prisma.$queryRaw`
    SELECT NOW() AS current_time
  `;

  console.log("Database connected:", result);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });