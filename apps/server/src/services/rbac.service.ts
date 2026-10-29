
import { prisma } from "@repo/db";

export async function getUserPermissions(userId: string) {
  const now = new Date();

  const assignments = await prisma.userRole.findMany({
    where: {
      userId,
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } },
      ],
    },
    include: {
      role: {
        include: {
          rolePermissions: {
            include: {
              permission: {
                include: {
                  resource: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const permissions = new Set<string>();

  for (const assignment of assignments) {
    for (const rolePermission of assignment.role.rolePermissions) {
      const permission = rolePermission.permission;

      permissions.add(
        `${permission.resource.slug}:${permission.action}`
      );
    }
  }

  return [...permissions];
}
