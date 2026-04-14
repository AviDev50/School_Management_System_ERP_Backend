import express from "express";
import {createSchoolWithAdmin,updateSchoolWithAdmin,superAdminRegister,superAdminLogin,addGradeRules,
	   getCurrentAcademicYear,
       createAcademicYear,
       updateAcademicYear,
       setCurrentAcademicYear} from "./superadmin.controller.js";
import { verifyToken} from "../authorization/authorization.controller.js";
import { superAdminMiddleware , validateSuperAdminSecret } from "../../middlewares/superadmin.middleware.js";

const router = express.Router();

router.post(
  "/createSchoolWithAdmin",
  superAdminMiddleware,
  createSchoolWithAdmin
);

router.put(
  "/updateSchoolWithAdmin",
  superAdminMiddleware,
  updateSchoolWithAdmin
);

router.post(
  "/superAdminRegister",
  validateSuperAdminSecret,
  superAdminRegister
);

router.post(
  "/superAdminLogin",
  superAdminLogin
);

router.post(
"/addGradeRules/:school_id", 
addGradeRules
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



export default router;
