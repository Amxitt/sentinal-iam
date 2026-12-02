
import crypto from "node:crypto";
import { prisma } from "@repo/db";
import { createAuditEvent } from "./audit.service.js";

const OTP_EXPIRY_MINUTES = 5;
const MAX_ATTEMPTS = 5;

function hashOTP(otp: string) {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

export async function createMFAChallenge(
  requestId: string,
  userId: string
) {
  const request = await prisma.accessRequest.findUnique({
    where: { id: requestId },
    include: {
      policyDecisions: {
        orderBy: { decidedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!request) throw new Error("ACCESS_REQUEST_NOT_FOUND");

  if (request.userId !== userId) {
    throw new Error("ACCESS_REQUEST_FORBIDDEN");
  }

  if (request.status !== "EVALUATED") {
    throw new Error("REQUEST_NOT_EVALUATED");
  }

  const decision = request.policyDecisions[0];

  if (decision?.decision !== "REQUIRE_MFA") {
    throw new Error("MFA_NOT_REQUIRED");
  }

  const existingChallenge = await prisma.mFAChallenge.findFirst({
    where: {
      accessRequestId: request.id,
      verifiedAt: null,
      expiresAt: { gt: new Date() },
    },
  });

  if (existingChallenge) {
    throw new Error("ACTIVE_CHALLENGE_EXISTS");
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashOTP(otp);

  const challenge = await prisma.mFAChallenge.create({
    data: {
      userId,
      accessRequestId: request.id,
      otpHash,
      expiresAt: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
    },
  });

  await createAuditEvent({
  userId,
  accessRequestId: request.id,
  eventType: "MFA",
  action: "CHALLENGE_CREATED",
  metadata: {
    challengeId: challenge.id,
    expiresAt: challenge.expiresAt.toISOString(),
  },
});

  // Development only: replace with email/SMS delivery later.
  console.log(`MFA OTP for ${userId}: ${otp}`);

  return {
    challengeId: challenge.id,
    expiresAt: challenge.expiresAt,
    message: "MFA challenge created. Check server console for the development OTP.",
  };
}

export async function verifyMFAChallenge(
  challengeId: string,
  userId: string,
  otp: string
) {
  const challenge = await prisma.mFAChallenge.findFirst({
    where: {
      id: challengeId,
      userId,
    },
  });

  if (!challenge) throw new Error("CHALLENGE_NOT_FOUND");

  if (challenge.verifiedAt) {
    throw new Error("CHALLENGE_ALREADY_USED");
  }

  if (challenge.expiresAt <= new Date()) {
    throw new Error("CHALLENGE_EXPIRED");
  }

  if (challenge.attempts >= MAX_ATTEMPTS) {
    throw new Error("MAX_ATTEMPTS_EXCEEDED");
  }

  const isValid = hashOTP(otp) === challenge.otpHash;

 if (!isValid) {
  const updatedChallenge = await prisma.mFAChallenge.update({
    where: { id: challenge.id },
    data: { attempts: { increment: 1 } },
  });

  await createAuditEvent({
    userId,
    accessRequestId: challenge.accessRequestId,
    eventType: "MFA",
    action: "VERIFICATION_FAILED",
    metadata: {
      challengeId: challenge.id,
      attempts: updatedChallenge.attempts,
    },
  });

  throw new Error("INVALID_OTP");
}

  return prisma.$transaction(async (tx) => {
    const updated = await tx.mFAChallenge.updateMany({
      where: {
        id: challenge.id,
        verifiedAt: null,
        expiresAt: { gt: new Date() },
        attempts: { lt: MAX_ATTEMPTS },
      },
      data: {
        verifiedAt: new Date(),
      },
    });

    if (updated.count !== 1) {
      throw new Error("CHALLENGE_ALREADY_USED");
    }

    await tx.accessRequest.update({
      where: { id: challenge.accessRequestId },
      data: { status: "COMPLETED" },
    });

    await tx.auditEvent.create({
  data: {
    userId,
    accessRequestId: challenge.accessRequestId,
    eventType: "MFA",
    action: "VERIFICATION_SUCCEEDED",
    metadata: {
      challengeId: challenge.id,
    },
  },
});

    return {
      verified: true,
      accessRequestId: challenge.accessRequestId,
      message: "MFA verification successful",
    };
  });
}
