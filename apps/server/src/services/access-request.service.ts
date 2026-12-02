
import { prisma } from "@repo/db";
import { createAuditEvent } from "./audit.service.js";

interface CreateAccessRequestInput {
  userId: string;
  sessionId: string;
  resourceId: string;
  requestedAction: string;
  reason?: string;
}

export async function createAccessRequest(
  input: CreateAccessRequestInput
) {
  const resource = await prisma.resource.findUnique({
    where: { id: input.resourceId },
  });

  if (!resource) {
    throw new Error("RESOURCE_NOT_FOUND");
  }

  const session = await prisma.session.findFirst({
    where: {
      id: input.sessionId,
      userId: input.userId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
  });

  if (!session) {
    throw new Error("INVALID_SESSION");
  }

 const accessRequest = await prisma.accessRequest.create({
  data: {
    userId: input.userId,
    sessionId: input.sessionId,
    resourceId: input.resourceId,
    requestedAction: input.requestedAction,
    reason: input.reason,
  },
  include: { resource: true },
});

await createAuditEvent({
  userId: input.userId,
  sessionId: input.sessionId,
  accessRequestId: accessRequest.id,
  eventType: "ACCESS_REQUEST",
  action: "CREATED",
  metadata: {
    resource: accessRequest.resource.slug,
    requestedAction: input.requestedAction,
  },
});

return accessRequest;
}

export async function getUserAccessRequests(userId: string) {
  return prisma.accessRequest.findMany({
    where: { userId },
    include: {
      resource: true,
      riskAssessments: true,
      policyDecisions: true,
    },
    orderBy: { requestedAt: "desc" },
  });
}
