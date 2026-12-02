
import { prisma } from "@repo/db";
import type { Prisma, RiskLevel } from "@repo/db";

function getRiskLevel(score: number): RiskLevel {
  if (score >= 75) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "MEDIUM";
  return "LOW";
}

export async function assessAccessRequest(requestId: string) {
  const request = await prisma.accessRequest.findUnique({
    where: { id: requestId },
    include: {
      session: {
        include: { device: true },
      },
      resource: true,
    },
  });

  if (!request) {
    throw new Error("ACCESS_REQUEST_NOT_FOUND");
  }

  if (request.status !== "PENDING") {
    throw new Error("REQUEST_ALREADY_EVALUATED");
  }

    let score = 0;

    const signals: Record<string, string | number> = {};
  // Device familiarity
  if (!request.session.deviceId) {
    score += 25;
    signals.device = "UNKNOWN_DEVICE";
  } else {
    signals.device = "RECOGNIZED_DEVICE";
  }

  // IP familiarity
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

  // Resource sensitivity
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

  score = Math.min(score, 100);

  const riskLevel = getRiskLevel(score);

  return prisma.riskAssessment.create({
    data: {
      accessRequestId: request.id,
      riskScore: score,
      riskLevel,
      signals,
    },
  });
}
