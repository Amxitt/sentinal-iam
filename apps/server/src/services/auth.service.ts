import { prisma } from "@repo/db";
import bcrypt from "bcrypt";
import { hashSessionToken } from "../utils/token.js";
import { createHash, randomBytes } from "node:crypto";

interface RegisterInput {
  displayName: string;
  username: string;
  email: string;
  password: string;
}

interface LoginInput {
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
}



// REGISTER
export async function registerUser(input: RegisterInput) {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email: input.email },
        { username: input.username },
      ],
    },
  });

  if (existingUser) {
    if (existingUser.email === input.email) {
      throw new Error("EMAIL_ALREADY_EXISTS");
    }

    throw new Error("USERNAME_ALREADY_EXISTS");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  return prisma.user.create({
    data: {
      displayName: input.displayName,
      username: input.username,
      email: input.email,
      passwordHash,
    },
    select: {
      id: true,
      displayName: true,
      username: true,
      email: true,
      status: true,
      createdAt: true,
    },
  });
}

// LOGIN
export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new Error("INVALID_CREDENTIALS");
  }

  if (user.status !== "ACTIVE") {
    throw new Error("ACCOUNT_NOT_ACTIVE");
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const sessionToken = randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(sessionToken);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      expiresAt,
    },
  });

  return {
    token: sessionToken,
    user: {
      id: user.id,
      displayName: user.displayName,
      username: user.username,
      email: user.email,
      status: user.status,
    },
  };
}

export async function logoutUser(sessionId: string) {
  await prisma.session.updateMany({
    where: {
      id: sessionId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}