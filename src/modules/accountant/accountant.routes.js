import express from "express";
import {
  getAccountantByIdAccountantSide,
  getAccountantAttendanceForAccountantSide
} from "./accountant.controller.js";
import { authMiddleware } from '../../middlewares/auth.middleware.js';
import {studentUpload} from "../../middlewares/student.multer.js";
import { teacherUpload } from "../../middlewares/teacher.multer.js";
import { accountantUpload } from "../../middlewares/accountant.multer.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";
const router = express.Router();
import { getAllClasses,createSection,updateSection,getAllSections,deleteSection } from "../schooladmin/schooladmin.controller.js";

router.get(
  "/getAllClasses",
  authMiddleware,
  checkPermission("manage_classes"),
  getAllClasses,
);

router.post(
  "/createSection",
  authMiddleware,
  checkPermission("manage_sections"),
  createSection,
);

//best way layered architecture
router.put(
  "/updateSection",
  authMiddleware,
  checkPermission("manage_sections"),
  updateSection,
);

router.get(
  "/getAllSections",
  authMiddleware,
  checkPermission("manage_sections"),
  getAllSections,
);

router.delete(
  "/deleteSection",
  authMiddleware,
  checkPermission("manage_sections"),
  deleteSection,
);

router.get(
  "/getAccountantByIdAccountantSide",
  authMiddleware,
  checkPermission("manage_sections"),
  getAccountantByIdAccountantSide,
);

router.get(
  "/getAccountantAttendanceForAccountantSide",
  authMiddleware,
 checkPermission("manage_sections"),
  getAccountantAttendanceForAccountantSide
);

export default router
