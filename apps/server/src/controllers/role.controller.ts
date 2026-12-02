
import type { Request, Response } from "express";
import { z } from "zod";
import {
  assignRoleToUser,
  revokeRoleFromUser,
  createRole,
  getAllRoles,
  updateRole,
  deleteRole,
  setRolePermissions,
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

const createRoleSchema = z.object({
  name: z.string().trim().min(3).max(50)
    .regex(/^[A-Z][A-Z0-9_]*$/),
  description: z.string().trim().max(250).optional(),
});

const updateRoleSchema = z.object({
  name: z.string().trim().min(3).max(50)
    .regex(/^[A-Z][A-Z0-9_]*$/).optional(),
  description: z.string().trim().max(250).nullable().optional(),
}).refine(
  (data) => data.name !== undefined || data.description !== undefined,
  { message: "At least one field must be provided" }
);

const rolePermissionsSchema = z.object({
  permissionIds: z.array(z.string().uuid()).max(200),
});

// ASSIGN ROLE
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
      return res.status(401).json({ message: "Authentication required" });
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
        return res.status(400).json({
          message: "Expiry date must be in the future",
        });
      }
    }

    console.error("Role assignment error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// REVOKE ROLE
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
    return res.status(500).json({ message: "Internal server error" });
  }
}

// CREATE ROLE
export async function createRoleController(req: Request, res: Response) {
  const validation = createRoleSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid role data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const role = await createRole(validation.data);

    return res.status(201).json({
      message: "Role created successfully",
      role,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "ROLE_NAME_EXISTS") {
      return res.status(409).json({ message: "Role name already exists" });
    }

    console.error("Role creation error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// LIST ROLES
export async function getRolesController(_req: Request, res: Response) {
  try {
    const roles = await getAllRoles();

    return res.status(200).json({ roles });
  } catch (error) {
    console.error("Role retrieval error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// UPDATE ROLE
export async function updateRoleController(req: Request, res: Response) {
  const validation = updateRoleSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid role update data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const roleId = req.params.roleId;
    if(typeof roleId !== "string"){
      return res.status(400).json({message: "Invalid role ID"});
    }
    const role = await updateRole(roleId, validation.data);

    return res.status(200).json({
      message: "Role updated successfully",
      role,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ROLE_NOT_FOUND") {
        return res.status(404).json({ message: "Role not found" });
      }
      if (error.message === "SYSTEM_ROLE_PROTECTED") {
        return res.status(403).json({ message: "System roles cannot be modified" });
      }
      if (error.message === "ROLE_NAME_EXISTS") {
        return res.status(409).json({ message: "Role name already exists" });
      }
    }

    console.error("Role update error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// DELETE ROLE
export async function deleteRoleController(req: Request, res: Response) {
    
  try {
    const roleId = req.params.roleId;
    if(typeof roleId !== "string"){
      return res.status(400).json({message: "Invalid role ID"});
    }
    await deleteRole(roleId);

    return res.status(200).json({ message: "Role deleted successfully" });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ROLE_NOT_FOUND") {
        return res.status(404).json({ message: "Role not found" });
      }
      if (error.message === "SYSTEM_ROLE_PROTECTED") {
        return res.status(403).json({ message: "System roles cannot be deleted" });
      }
      if (error.message === "ROLE_HAS_ASSIGNED_USERS") {
        return res.status(409).json({
          message: "Revoke this role from all users before deleting it",
        });
      }
    }

    console.error("Role deletion error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// REPLACE ROLE PERMISSIONS
export async function setRolePermissionsController(
  req: Request,
  res: Response
) {
  const validation = rolePermissionsSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid permission data",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const roleId = req.params.roleId;
    if(typeof roleId !== "string"){
      return res.status(400).json({message: "Invalid role ID"});
    }
    const role = await setRolePermissions(
      roleId,
      validation.data.permissionIds
    );

    return res.status(200).json({
      message: "Role permissions updated successfully",
      role,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ROLE_NOT_FOUND") {
        return res.status(404).json({ message: "Role not found" });
      }
      if (error.message === "SYSTEM_ROLE_PROTECTED") {
        return res.status(403).json({
          message: "System role permissions cannot be modified",
        });
      }
      if (error.message === "PERMISSION_NOT_FOUND") {
        return res.status(404).json({ message: "One or more permissions were not found" });
      }
      if (error.message === "DUPLICATE_PERMISSION_IDS") {
        return res.status(400).json({ message: "Duplicate permission IDs provided" });
      }
    }

    console.error("Role permission update error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
