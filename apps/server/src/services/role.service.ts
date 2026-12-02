
import { prisma } from "@repo/db";

interface AssignRoleInput {
  userId: string;
  roleId: string;
  assignedByUserId: string;
  expiresAt?: Date;
}

interface CreateRoleInput {
  name: string;
  description?: string;
}

interface UpdateRoleInput {
  name?: string;
  description?: string | null;
}

// ASSIGN ROLE TO USER

export async function assignRoleToUser(input: AssignRoleInput) {
  try {
    console.log("[ASSIGN ROLE] Started");

    // 1. Find user
    console.log("[ASSIGN ROLE] Checking user:", input.userId);

    const user = await prisma.user.findUnique({
      where: { id: input.userId },
      select: { id: true },
    });

    console.log("[ASSIGN ROLE] User lookup completed");

    if (!user) throw new Error("USER_NOT_FOUND");

    // 2. Find role
    console.log("[ASSIGN ROLE] Checking role:", input.roleId);

    const role = await prisma.role.findUnique({
      where: { id: input.roleId },
      select: { id: true, name: true },
    });

    console.log("[ASSIGN ROLE] Role lookup completed");

    if (!role) throw new Error("ROLE_NOT_FOUND");

    // 3. Validate expiry
    if (input.expiresAt && input.expiresAt <= new Date()) {
      throw new Error("INVALID_EXPIRY_DATE");
    }

    // 4. Create or update role assignment
    console.log("[ASSIGN ROLE] Starting upsert");

    const assignment = await prisma.userRole.upsert({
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
          select: { id: true, name: true },
        },
      },
    });

    console.log("[ASSIGN ROLE] Upsert successful");

    return assignment;

  } catch (error) {
    console.error("[ASSIGN ROLE] FAILED:", error);
    throw error;
  }
}


// REVOKE ROLE FROM USER
export async function revokeRoleFromUser(
  userId: string,
  roleId: string
) {
  const result = await prisma.userRole.deleteMany({
    where: { userId, roleId },
  });

  return result.count > 0;
}

// CREATE CUSTOM ROLE
export async function createRole(input: CreateRoleInput) {
  const existing = await prisma.role.findUnique({
    where: { name: input.name },
  });

  if (existing) throw new Error("ROLE_NAME_EXISTS");

  return prisma.role.create({
    data: {
      name: input.name,
      description: input.description,
      isSystem: false,
    },
  });
}

// LIST ROLES
export async function getAllRoles() {
  return prisma.role.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: {
        select: {
          userRoles: true,
          rolePermissions: true,
        },
      },
    },
  });
}

// UPDATE CUSTOM ROLE
export async function updateRole(
  roleId: string,
  input: UpdateRoleInput
) {
  const role = await prisma.role.findUnique({
    where: { id: roleId },
  });

  if (!role) throw new Error("ROLE_NOT_FOUND");
  if (role.isSystem) throw new Error("SYSTEM_ROLE_PROTECTED");

  if (input.name && input.name !== role.name) {
    const existing = await prisma.role.findUnique({
      where: { name: input.name },
    });

    if (existing) throw new Error("ROLE_NAME_EXISTS");
  }

  return prisma.role.update({
    where: { id: roleId },
    data: input,
  });
}

// DELETE CUSTOM ROLE
export async function deleteRole(roleId: string) {
  const role = await prisma.role.findUnique({
    where: { id: roleId },
    include: {
      _count: {
        select: { userRoles: true },
      },
    },
  });

  if (!role) throw new Error("ROLE_NOT_FOUND");
  if (role.isSystem) throw new Error("SYSTEM_ROLE_PROTECTED");

  // Don't silently revoke access from users.
  if (role._count.userRoles > 0) {
    throw new Error("ROLE_HAS_ASSIGNED_USERS");
  }

  await prisma.$transaction([
    prisma.rolePermission.deleteMany({
      where: { roleId },
    }),
    prisma.role.delete({
      where: { id: roleId },
    }),
  ]);
}

// REPLACE A ROLE'S PERMISSION SET
export async function setRolePermissions(
  roleId: string,
  permissionIds: string[]
) {
  const role = await prisma.role.findUnique({
    where: { id: roleId },
  });

  if (!role) throw new Error("ROLE_NOT_FOUND");
  if (role.isSystem) throw new Error("SYSTEM_ROLE_PROTECTED");

  const uniqueIds = [...new Set(permissionIds)];

  if (uniqueIds.length !== permissionIds.length) {
    throw new Error("DUPLICATE_PERMISSION_IDS");
  }

  const permissions = await prisma.permission.findMany({
    where: {
      id: { in: uniqueIds },
    },
    select: { id: true },
  });

  if (permissions.length !== uniqueIds.length) {
    throw new Error("PERMISSION_NOT_FOUND");
  }

  await prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({
      where: { roleId },
    });

    if (uniqueIds.length > 0) {
      await tx.rolePermission.createMany({
        data: uniqueIds.map((permissionId) => ({
          roleId,
          permissionId,
        })),
      });
    }
  });

  return prisma.role.findUnique({
    where: { id: roleId },
    include: {
      rolePermissions: {
        include: {
          permission: {
            include: { resource: true },
          },
        },
      },
    },
  });
}
