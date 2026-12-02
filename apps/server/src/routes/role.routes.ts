
import { Router } from "express";
import {
  assignRoleController,
  revokeRoleController,
  createRoleController,
  getRolesController,
  updateRoleController,
  deleteRoleController,
  setRolePermissionsController,
} from "../controllers/role.controller.js";

import { authenticateSession } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/authorize.middleware.js";

const roleRouter = Router();

// All role routes require authentication.
roleRouter.use(authenticateSession);

// Role CRUD
roleRouter.post(
  "/",
  requirePermission("roles", "CREATE"),
  createRoleController
);

roleRouter.get(
  "/",
  requirePermission("roles", "READ"),
  getRolesController
);

roleRouter.patch(
  "/:roleId",
  requirePermission("roles", "UPDATE"),
  updateRoleController
);

roleRouter.delete(
  "/revoke",
  requirePermission("roles", "UPDATE"),
  revokeRoleController
);

roleRouter.delete(
  "/:roleId",
  requirePermission("roles", "DELETE"),
  deleteRoleController
);

// Role-permission management
roleRouter.put(
  "/:roleId/permissions",
  requirePermission("roles", "UPDATE"),
  setRolePermissionsController
);

// User-role assignment
roleRouter.post(
  "/assign",
  requirePermission("roles", "UPDATE"),
  assignRoleController
);



export default roleRouter;
