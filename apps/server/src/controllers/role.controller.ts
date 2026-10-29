
import type { Request, Response } from "express";
import { z } from "zod";
import {
  assignRoleToUser,
  revokeRoleFromUser,
} from "../services/role.service.js";

const assignRoleSchema = z.object({
  userId: z.string().uuid(),
  roleId: z.string().uuid(),
  expiresAt: z.string().datetime().optional(),
});

const revokeRoleSchema = z.object({
  userId: z.string().uuid(),
  roleId: z.string().uuid(),
});

export async function assignRoleController(req: Request, res: Response) {
  const validation = assignRoleSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid role assignment data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    if (!req.auth) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const assignment = await assignRoleToUser({
      ...validation.data,
      assignedByUserId: req.auth.userId,
      expiresAt: validation.data.expiresAt
        ? new Date(validation.data.expiresAt)
        : undefined,
    });

    return res.status(201).json({
      message: "Role assigned successfully",
      assignment,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "USER_NOT_FOUND") {
        return res.status(404).json({ message: "User not found" });
      }

      if (error.message === "ROLE_NOT_FOUND") {
        return res.status(404).json({ message: "Role not found" });
      }

      if (error.message === "INVALID_EXPIRY_DATE") {
        return res.status(400).json({ message: "Expiry date must be in the future" });
      }
    }

    console.error("Role assignment error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export async function revokeRoleController(req: Request, res: Response) {
  const validation = revokeRoleSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid role revocation data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const revoked = await revokeRoleFromUser(
      validation.data.userId,
      validation.data.roleId
    );

    if (!revoked) {
      return res.status(404).json({
        message: "Role assignment not found",
      });
    }

    return res.status(200).json({
      message: "Role revoked successfully",
    });
  } catch (error) {
    console.error("Role revocation error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}
