import express from "express";
import {
  createSchoolWithAdmin,
  updateSchoolWithAdmin,
  superAdminRegister,
  superAdminLogin,
  addGradeRules,
  getCurrentAcademicYear,
  createAcademicYear,
  updateAcademicYear,
  getAllSchoolDetails,
  getAllSchoolAdminDetails,
  getSchoolDetails,
  deleteSchool,
  setCurrentAcademicYear,
  restoreSchool,
  getSchoolAdminProfile,
  getSupportTickets,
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

router.get("/getAllSchoolDetails", superAdminMiddleware, getAllSchoolDetails);

router.get(
  "/getAllSchoolAdminDetails",
  superAdminMiddleware,
  getAllSchoolAdminDetails,
);

router.post(
  "/superAdminRegister",
  validateSuperAdminSecret,
  superAdminRegister,
);

router.post("/superAdminLogin", superAdminLogin);

router.post("/addGradeRules/:school_id", superAdminMiddleware, addGradeRules);

router.get(
  "/getCurrentAcademicYear",
  superAdminMiddleware,
  getCurrentAcademicYear,
);

router.post("/createAcademicYear", superAdminMiddleware, createAcademicYear);

router.put("/updateAcademicYear", superAdminMiddleware, updateAcademicYear);

router.put(
  "/setCurrentAcademicYear",
  superAdminMiddleware,
  setCurrentAcademicYear,
);

router.get(
  "/getSchoolDetails/:school_id",
  superAdminMiddleware,
  getSchoolDetails,
);

router.delete("/deleteSchool/:school_id", superAdminMiddleware, deleteSchool);

router.put("/restoreSchool/:school_id", superAdminMiddleware, restoreSchool);

router.get(
  "/getSchoolAdminProfile/:admin_id",
  superAdminMiddleware,
  getSchoolAdminProfile,
);

router.get(
  "/getSupportTickets",
  superAdminMiddleware,
  getSupportTickets
);

export default router;
