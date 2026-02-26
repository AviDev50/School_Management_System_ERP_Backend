import express from "express";
import {
  getStudentDetailsByIdStudentSide,
  getStudentAttendanceForStudentSide
} from "./student.controller.js";
import { authMiddleware } from '../../middlewares/auth.middleware.js';
import {studentUpload} from "../../middlewares/student.multer.js"
import { teacherUpload } from "../../middlewares/teacher.multer.js";
import { accountantUpload } from "../../middlewares/accountant.multer.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";

const router = express.Router();

router.get(
  "/getStudentDetailsByIdStudentSide",
  authMiddleware,
  checkPermission("view_students"),
  getStudentDetailsByIdStudentSide,
);
router.get(
  "/getStudentDetailsByIdStudentSide",
  authMiddleware,
  checkPermission("view_students"),
  getStudentDetailsByIdStudentSide,
);

router.get(
  "/getStudentAttendanceForStudentSide",
  authMiddleware,
  checkPermission("view_students"), 
  getStudentAttendanceForStudentSide
);




export default router;
