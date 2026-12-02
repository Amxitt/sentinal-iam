
import "dotenv/config";
import { prisma, pool } from "./index.js";

async function main() {
  const email = "admin@example.com";

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error(`User not found: ${email}`);
  }

  const role = await prisma.role.findUnique({
    where: { name: "SUPER_ADMIN" },
  });

  if (!role) {
    throw new Error("SUPER_ADMIN role not found. Run the seed script first.");
  }

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: user.id,
        roleId: role.id,
      },
    },
    create: {
      userId: user.id,
      roleId: role.id,
    },
    update: {
      expiresAt: null,
    },
  });

  console.log(`SUPER_ADMIN assigned to ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
