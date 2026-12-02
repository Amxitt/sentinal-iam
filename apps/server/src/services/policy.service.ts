
import { prisma } from "@repo/db";
import { createAuditEvent } from "./audit.service.js";

type PolicyCondition = {
  riskLevel?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  resourceClassification?: "PUBLIC" | "INTERNAL" | "CONFIDENTIAL" | "RESTRICTED";
  requestedAction?: string;
};

export async function evaluateAccessRequest(
  requestId: string,
  userId: string
) {
  const request = await prisma.accessRequest.findUnique({
    where: { id: requestId },
    include: {
      riskAssessments: {
        orderBy: { assessedAt: "desc" },
        take: 1,
      },
      resource: true,
    },
  });

  if (!request) {
    throw new Error("ACCESS_REQUEST_NOT_FOUND");
  }

  if (request.userId !== userId) {
    throw new Error("ACCESS_REQUEST_FORBIDDEN");
  }

  if (request.status !== "PENDING") {
    throw new Error("REQUEST_ALREADY_EVALUATED");
  }

  const riskAssessment = request.riskAssessments[0];

  if (!riskAssessment) {
    throw new Error("RISK_ASSESSMENT_REQUIRED");
  }

  const policies = await prisma.policy.findMany({
    where: { isActive: true },
    include: {
      rules: {
        where: { isEnabled: true },
        orderBy: { priority: "asc" },
      },
    },
    orderBy: { priority: "asc" },
  });

  let matchedPolicy = null;
  let matchedRule = null;

  for (const policy of policies) {
    for (const rule of policy.rules) {
      const condition = rule.condition as PolicyCondition;

      const matches =
        (!condition.riskLevel ||
          condition.riskLevel === riskAssessment.riskLevel) &&
        (!condition.resourceClassification ||
          condition.resourceClassification === request.resource.classification) &&
        (!condition.requestedAction ||
          condition.requestedAction === request.requestedAction);

      if (matches) {
        matchedPolicy = policy;
        matchedRule = rule;
        break;
      }
    }

    if (matchedRule) break;
  }

  const decision = matchedRule?.effect ?? "DENY";

  const reason = matchedRule
    ? `Matched policy "${matchedPolicy!.name}" and rule "${matchedRule.name}"`
    : "No policy rule matched. Access denied by default.";

  const result = await prisma.$transaction(async (tx) => {
    const policyDecision = await tx.policyDecision.create({
      data: {
        accessRequestId: request.id,
        policyId: matchedPolicy?.id ?? (
          policies[0]?.id ?? (() => {
            throw new Error("NO_ACTIVE_POLICY");
          })()
        ),
        riskAssessmentId: riskAssessment.id,
        decision,
        reason,
      },
    });

    await tx.accessRequest.update({
      where: { id: request.id },
      data: { status: "EVALUATED" },
    });

    return policyDecision;
  });

  await createAuditEvent({
  userId: request.userId,
  sessionId: request.sessionId,
  accessRequestId: request.id,
  eventType: "POLICY_EVALUATION",
  action: decision,
  metadata: {
    policyId: matchedPolicy?.id ?? null,
    decision,
    reason,
    riskLevel: riskAssessment.riskLevel,
  },
});

return result;
}
