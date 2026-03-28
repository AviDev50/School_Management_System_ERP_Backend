import express from "express";
import {
  createSchoolWithAdmin,
  getSchoolAdminProfile,
  updateSchoolWithAdmin,
  superAdminRegister,
  superAdminLogin,
  addGradeRules,
} from "./superadmin.controller.js";
import { verifyToken } from "../authorization/authorization.controller.js";
import {
  superAdminMiddleware,
  validateSuperAdminSecret,
} from "../../middlewares/superadmin.middleware.js";

const router = express.Router();

router.post(
  "/createSchoolWithAdmin",
  superAdminMiddleware,
  createSchoolWithAdmin,
);

router.put(
  "/updateSchoolWithAdmin",
  superAdminMiddleware,
  updateSchoolWithAdmin,
);

router.post(
  "/getSchoolAdminProfile",
  superAdminMiddleware,
  getSchoolAdminProfile,
);

router.post(
  "/superAdminRegister",
  validateSuperAdminSecret,
  superAdminRegister,
);

router.post("/superAdminLogin", superAdminLogin);

router.post("/addGradeRules/:school_id", addGradeRules);

export default router;
