import express from "express";
import {
  createSchoolWithAdmin,
  getSchoolAdminProfile,
  updateSchoolWithAdmin,
  superAdminRegister,
  superAdminLogin,
  addGradeRules,
  getCurrentAcademicYear,
  createAcademicYear,
  updateAcademicYear,
  setCurrentAcademicYear
} from "./superadmin.controller.js";
import { verifyToken } from "../authorization/authorization.controller.js";
import {
  superAdminMiddleware,
  validateSuperAdminSecret,
} from "../../middlewares/superadmin.middleware.js";

const router = express.Router();
//All routes ke liye auth required hai isliye ye add kiya yaha 
// router.use(authMiddleware);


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

router.get(
  '/getCurrentAcademicYear',
  superAdminMiddleware,
  getCurrentAcademicYear
);

router.post(
  '/createAcademicYear',
  superAdminMiddleware,
  createAcademicYear
);

router.put(
  '/updateAcademicYear',
  superAdminMiddleware,
  updateAcademicYear
);

router.put(
  '/setCurrentAcademicYear',
  superAdminMiddleware,
  setCurrentAcademicYear
);

router.post("/superAdminLogin", superAdminLogin);

router.post("/addGradeRules/:school_id", addGradeRules);

export default router;
