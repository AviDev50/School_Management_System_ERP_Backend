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
import { getAllClasses,getMyNotifications } from "../schooladmin/schooladmin.controller.js";

router.get(
  "/getAllClasses",
  authMiddleware,
  checkPermission("manage_classes"),
  getAllClasses,
);

router.get(
  "/getAccountantByIdAccountantSide",
  authMiddleware,
  checkPermission("view_accountants"),
  getAccountantByIdAccountantSide,
);

router.get(
  "/getAccountantAttendanceForAccountantSide",
  authMiddleware,
 checkPermission("view_accountants"),
  getAccountantAttendanceForAccountantSide
);

router.get(
  "/getMyNotifications",
  authMiddleware,
  checkPermission("notification.view"),
  getMyNotifications,
);



export default router
