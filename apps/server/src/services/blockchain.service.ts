
import crypto from "node:crypto";
import { prisma } from "@repo/db";
import { generateMerkleTree } from "./merkle.service.js";

function generateEventHash(event: {
  id: string;
  userId: string | null;
  sessionId: string | null;
  deviceId: string | null;
  accessRequestId: string | null;
  eventType: string;
  action: string;
  metadata: unknown;
  createdAt: Date;
}) {
  const canonicalEvent = JSON.stringify({
    id: event.id,
    userId: event.userId,
    sessionId: event.sessionId,
    deviceId: event.deviceId,
    accessRequestId: event.accessRequestId,
    eventType: event.eventType,
    action: event.action,
    metadata: event.metadata,
    createdAt: event.createdAt.toISOString(),
  });

  return crypto
    .createHash("sha256")
    .update(canonicalEvent)
    .digest("hex");
}

export async function anchorAuditEvent(eventId: string) {
  const event = await prisma.auditEvent.findUnique({
    where: { id: eventId },
    include: { blockchainAnchor: true },
  });

  if (!event) {
    throw new Error("AUDIT_EVENT_NOT_FOUND");
  }

  if (event.blockchainAnchor) {
    throw new Error("AUDIT_EVENT_ALREADY_ANCHORED");
  }

  const contentHash = generateEventHash(event);

  return prisma.blockchainAnchor.create({
    data: {
      auditEventId: event.id,
      contentHash,
      network: "LOCAL",
      status: "CONFIRMED",
      anchoredAt: new Date(),
    },
  });
}



export async function anchorAuditBatch(batchSize = 10) {
  const safeBatchSize = Math.min(Math.max(batchSize, 1), 100);

  const events = await prisma.auditEvent.findMany({
    where: {
      blockchainAnchor: null,
    },
    orderBy: {
      createdAt: "asc",
    },
    take: safeBatchSize,
  });

  if (events.length === 0) {
    throw new Error("NO_UNANCHORED_EVENTS");
  }

  const eventHashes = events.map((event) =>
    generateEventHash(event)
  );

  const { root } = generateMerkleTree(eventHashes);

  return prisma.$transaction(async (tx) => {
    const batch = await tx.merkleBatch.create({
      data: {
        merkleRoot: root,
        network: "LOCAL",
        status: "PENDING",
        eventCount: events.length,
      },
    });

    await tx.blockchainAnchor.createMany({
      data: events.map((event, index) => ({
        auditEventId: event.id,
        contentHash: eventHashes[index],
        network: "LOCAL",
        status: "PENDING",
        batchId: batch.id,
        leafIndex: index,
      })),
    });

    return {
      batchId: batch.id,
      merkleRoot: root,
      eventCount: events.length,
      eventIds: events.map((event) => event.id),
    };
  });
}
