
import { prisma } from "@repo/db";
import type { Prisma } from "@repo/db";

interface CreateAuditEventInput {
  userId?: string;
  sessionId?: string;
  deviceId?: string;
  accessRequestId?: string;
  eventType: string;
  action: string;
  metadata?: Prisma.InputJsonObject;
}

export async function createAuditEvent(
  input: CreateAuditEventInput
) {
  return prisma.auditEvent.create({
    data: {
      userId: input.userId,
      sessionId: input.sessionId,
      deviceId: input.deviceId,
      accessRequestId: input.accessRequestId,
      eventType: input.eventType,
      action: input.action,
      metadata: input.metadata,
    },
  });
}

export async function getAuditEvents(limit = 50) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  return prisma.auditEvent.findMany({
    take: safeLimit,
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
        },
      },
      accessRequest: {
        select: {
          id: true,
          requestedAction: true,
          status: true,
        },
      },
    },
  });
}
