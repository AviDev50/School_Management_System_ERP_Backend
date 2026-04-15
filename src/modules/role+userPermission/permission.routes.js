import express from "express";
import {
  getAllPermissions,
  getRolePermissions,
  assignRolePermissions,
  removeRolePermission,
  getUsersByRole,
  getUserPermissions,
  saveUserPermissions,
} from "./permission.controller.js";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";

const router = express.Router();

/////////////////////////role-permissions/////////////////////////////////////////////////////////////
router.get(
  "/getAllPermissions",
  authMiddleware,
  checkPermission("manage_permissions"),
  getAllPermissions,
);

router.get(
  "/getRolePermissions/:role",
  authMiddleware,
  checkPermission("manage_permissions"),
  getRolePermissions,
);

router.post(
  "/assignRolePermissions",
  authMiddleware,
  checkPermission("manage_permissions"),
  assignRolePermissions,
);

router.post(
  "/removeRolePermission",
  authMiddleware,
  checkPermission("manage_permissions"),
  removeRolePermission,
);

router.get(
  "/getUsersByRole/:role",
  authMiddleware,
  checkPermission("manage_permissions"),
  getUsersByRole,
);
router.get(
  "/getUserPermissions/:user_id/permissions",
  authMiddleware,
  checkPermission("manage_permissions"),
  getUserPermissions,
);
router.post(
  "/saveUserPermissions",
  authMiddleware,
  checkPermission("manage_permissions"),
  saveUserPermissions,
);

export default router;
