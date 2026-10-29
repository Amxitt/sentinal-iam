
import { prisma } from "@repo/db";

interface AssignRoleInput {
  userId: string;
  roleId: string;
  assignedByUserId: string;
  expiresAt?: Date;
}

export async function assignRoleToUser(input: AssignRoleInput) {
  const [user, role] = await Promise.all([
    prisma.user.findUnique({
      where: { id: input.userId },
      select: { id: true },
    }),
    prisma.role.findUnique({
      where: { id: input.roleId },
      select: { id: true, name: true },
    }),
  ]);

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  if (!role) {
    throw new Error("ROLE_NOT_FOUND");
  }

  if (input.expiresAt && input.expiresAt <= new Date()) {
    throw new Error("INVALID_EXPIRY_DATE");
  }

  return prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: input.userId,
        roleId: input.roleId,
      },
    },
    create: {
      userId: input.userId,
      roleId: input.roleId,
      assignedByUserId: input.assignedByUserId,
      expiresAt: input.expiresAt,
    },
    update: {
      assignedByUserId: input.assignedByUserId,
      assignedAt: new Date(),
      expiresAt: input.expiresAt ?? null,
    },
    include: {
      role: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function revokeRoleFromUser(
  userId: string,
  roleId: string
) {
  const result = await prisma.userRole.deleteMany({
    where: {
      userId,
      roleId,
    },
  });

  return result.count > 0;
}
