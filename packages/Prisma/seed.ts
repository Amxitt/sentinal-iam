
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

const policyDefinitions = [
  {
    name: "Critical Risk Policy",
    description: "Denies access requests classified as critical risk",
    priority: 1,
    rules: [
      {
        name: "Deny Critical Risk",
        condition: { riskLevel: "CRITICAL" },
        effect: "DENY" as const,
        priority: 1,
      },
    ],
  },
  {
    name: "High Risk Policy",
    description: "Requires MFA for high-risk access requests",
    priority: 2,
    rules: [
      {
        name: "Require MFA for High Risk",
        condition: { riskLevel: "HIGH" },
        effect: "REQUIRE_MFA" as const,
        priority: 1,
      },
    ],
  },
  {
    name: "Standard Risk Policy",
    description: "Requires MFA for medium risk and allows low-risk requests",
    priority: 3,
    rules: [
      {
        name: "Require MFA for Medium Risk",
        condition: { riskLevel: "MEDIUM" },
        effect: "REQUIRE_MFA" as const,
        priority: 1,
      },
      {
        name: "Allow Low Risk",
        condition: { riskLevel: "LOW" },
        effect: "ALLOW" as const,
        priority: 2,
      },
    ],
  },
];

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

  // 7. Seed default policies and their rules
for (const policyDefinition of policyDefinitions) {
  const { rules, ...policyData } = policyDefinition;

  const existingPolicy = await prisma.policy.findFirst({
    where: { name: policyData.name },
  });

  const policy = existingPolicy
    ? await prisma.policy.update({
        where: { id: existingPolicy.id },
        data: {
          description: policyData.description,
          priority: policyData.priority,
          isActive: true,
        },
      })
    : await prisma.policy.create({
        data: policyData,
      });

  // Replace rules belonging to this default policy
  await prisma.policyRule.deleteMany({
    where: { policyId: policy.id },
  });

  await prisma.policyRule.createMany({
    data: rules.map((rule) => ({
      ...rule,
      policyId: policy.id,
      condition: rule.condition,
    })),
  });
}

console.log("RBAC and policy seed completed successfully!");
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
