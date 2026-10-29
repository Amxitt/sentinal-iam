
import { Router } from "express";
import {
  assignRoleController,
  revokeRoleController,
} from "../controllers/role.controller.js";
import { authenticateSession } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/authorize.middleware.js";

const roleRouter = Router();

roleRouter.post(
  "/assign",
  authenticateSession,
  requirePermission("roles", "UPDATE"),
  assignRoleController
);

roleRouter.delete(
  "/revoke",
  authenticateSession,
  requirePermission("roles", "UPDATE"),
  revokeRoleController
);

export default roleRouter;
