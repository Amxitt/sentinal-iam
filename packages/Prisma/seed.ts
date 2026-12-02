
import { prisma, pool } from "@repo/db";


const resources = [
  { name: "User Management", slug: "users" },
  { name: "Role Management", slug: "roles" },
  { name: "Audit Logs", slug: "audit-logs" },
  { name: "Security Dashboard", slug: "security-dashboard" },
  { name: "Access Requests", slug: "access-requests" },
  { name: "Policy Management", slug: "policies" },
  { name: "Confidential Reports", slug: "confidential-reports" },
];

const roleDefinitions = [
  {
    name: "SUPER_ADMIN",
    description: "Full system administration",
    isSystem: true,
  },
  {
    name: "SECURITY_ADMIN",
    description: "Manages security configuration",
    isSystem: true,
  },
  {
    name: "SECURITY_ANALYST",
    description: "Monitors security events and access activity",
    isSystem: true,
  },
  {
    name: "EMPLOYEE",
    description: "Standard organizational user",
    isSystem: true,
  },
];

const permissionDefinitions = [
  ["users", "READ"],
  ["users", "CREATE"],
  ["users", "UPDATE"],
  ["users", "DELETE"],

  ["roles", "READ"],
  ["roles", "CREATE"],
  ["roles", "UPDATE"],
  ["roles", "DELETE"],

  ["audit-logs", "READ"],
  ["audit-logs", "EXPORT"],
  ["audit-logs", "VERIFY_INTEGRITY"],

  ["security-dashboard", "READ"],

  ["access-requests", "READ"],
  ["access-requests", "CREATE"],

  ["policies", "READ"],
  ["policies", "CREATE"],
  ["policies", "UPDATE"],
  ["policies", "DELETE"],

  ["confidential-reports", "READ"],
] as const;

async function main() {
  // 1. Create resources
  const resourceIds: Record<string, string> = {};

  for (const resource of resources) {
    const created = await prisma.resource.upsert({
      where: { slug: resource.slug },
      update: { name: resource.name },
      create: resource,
    });

    resourceIds[resource.slug] = created.id;
  }

  // 2. Create roles
  const roleIds: Record<string, string> = {};

  for (const role of roleDefinitions) {
    const created = await prisma.role.upsert({
    where: { name: role.name },
    update: {
      description: role.description,
      isSystem: role.isSystem,
    },
    create: role,
  });

    roleIds[role.name] = created.id;
  }

  // 3. Create permissions
  const permissionIds: Record<string, string> = {};

  for (const [resourceSlug, action] of permissionDefinitions) {
    const resourceId = resourceIds[resourceSlug];

    const permission = await prisma.permission.upsert({
      where: {
        resourceId_action: {
          resourceId,
          action,
        },
      },
      update: {},
      create: {
        resourceId,
        action,
      },
    });

    permissionIds[`${resourceSlug}:${action}`] = permission.id;
  }

  // 4. Define role-permission assignments
  const assignments: Record<string, string[]> = {
    SUPER_ADMIN: Object.keys(permissionIds),

    SECURITY_ADMIN: [
      "users:READ",
      "users:CREATE",
      "users:UPDATE",
      "roles:READ",
      "audit-logs:READ",
      "audit-logs:EXPORT",
      "audit-logs:VERIFY_INTEGRITY",
      "security-dashboard:READ",
      "access-requests:READ",
      "policies:READ",
      "policies:CREATE",
      "policies:UPDATE",
    ],

    SECURITY_ANALYST: [
      "audit-logs:READ",
      "audit-logs:EXPORT",
      "audit-logs:VERIFY_INTEGRITY",
      "security-dashboard:READ",
      "access-requests:READ",
    ],

    EMPLOYEE: [
      "access-requests:CREATE",
      "confidential-reports:READ",
    ],
  };

  // 5. Remove existing role-permission mappings
for (const roleName of Object.keys(assignments)) {
  await prisma.rolePermission.deleteMany({
    where: {
      roleId: roleIds[roleName],
    },
  });
}

// 6. Insert updated role-permission mappings
for (const [roleName, permissions] of Object.entries(assignments)) {
  for (const permissionKey of permissions) {
    await prisma.rolePermission.create({
      data: {
        roleId: roleIds[roleName],
        permissionId: permissionIds[permissionKey],
      },
    });
  }
}

  console.log("RBAC seed completed successfully!");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
