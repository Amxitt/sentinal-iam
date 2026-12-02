import { prisma } from "@repo/db";
import type { RiskLevel } from "@repo/db";
import { createAuditEvent } from "./audit.service.js";

function getRiskLevel(score: number): RiskLevel {
  if (score >= 75) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "MEDIUM";
  return "LOW";
}

export async function assessAccessRequest(
  requestId: string,
  userId: string
) {
  // 1. Fetch access request
  const request = await prisma.accessRequest.findUnique({
    where: { id: requestId },
    include: {
      session: {
        include: { device: true },
      },
      resource: true,
    },
  });

  // 2. Check existence
  if (!request) {
    throw new Error("ACCESS_REQUEST_NOT_FOUND");
  }

  // 3. Check ownership
  if (request.userId !== userId) {
    throw new Error("ACCESS_REQUEST_FORBIDDEN");
  }

    const existingAssessment = await prisma.riskAssessment.findFirst({
    where: { accessRequestId: request.id },
    });

    if (existingAssessment) {
    throw new Error("RISK_ALREADY_ASSESSED");
  }

  // 4. Check request status
  if (request.status !== "PENDING") {
    throw new Error("REQUEST_ALREADY_EVALUATED");
  }

  let score = 0;

  const signals: Record<string, string | number> = {};

  // 5. Device familiarity
  if (!request.session.deviceId) {
    score += 25;
    signals.device = "UNKNOWN_DEVICE";
  } else {
    signals.device = "RECOGNIZED_DEVICE";
  }

  // 6. IP familiarity
  const previousSessions = await prisma.session.findMany({
    where: {
      userId: request.userId,
      id: { not: request.sessionId },
      ipAddress: { not: null },
    },
    select: { ipAddress: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const previousIPs = previousSessions
    .map((session) => session.ipAddress)
    .filter((ip): ip is string => ip !== null);

  const currentIP = request.session.ipAddress;

  if (!previousIPs.length) {
    score += 5;
    signals.ip = "NO_IP_HISTORY";
  } else if (currentIP && !previousIPs.includes(currentIP)) {
    score += 15;
    signals.ip = "NEW_IP";
  } else {
    signals.ip = "FAMILIAR_IP";
  }

  // 7. Resource sensitivity
  const classification = request.resource.classification;

  const classificationScores = {
    PUBLIC: 0,
    INTERNAL: 5,
    CONFIDENTIAL: 15,
    RESTRICTED: 25,
  };

  const resourceScore = classificationScores[classification];

  score += resourceScore;
  signals.resourceClassification = classification;
  signals.resourceRiskScore = resourceScore;

  // 8. Calculate final risk
  score = Math.min(score, 100);

  const riskLevel = getRiskLevel(score);

  // 9. Save assessment
  const assessment = await prisma.riskAssessment.create({
  data: {
    accessRequestId: request.id,
    riskScore: score,
    riskLevel,
    signals,
  },
});

await createAuditEvent({
  userId: request.userId,
  sessionId: request.sessionId,
  accessRequestId: request.id,
  eventType: "RISK_ASSESSMENT",
  action: "COMPLETED",
  metadata: {
    riskScore: score,
    riskLevel,
    signals,
  },
});

return assessment;
}
