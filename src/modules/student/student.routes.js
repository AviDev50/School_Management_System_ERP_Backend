import express from "express";
import {
  getStudentDetailsByIdStudentSide,
  getStudentAttendanceForStudentSide,
  submitHomework,
  getStudentHomeworkSubjectWise,
  getStudentFeesStudentSide,
} from "./student.controller.js";
import {
  getMyNotifications,
  markAllAsRead
} from "../inapp+pushnotification/pushnotification.controller.js"
import { 
  studentHomeworkUpload 
} from "../../middlewares/homework.multer.js";
import { authMiddleware } from '../../middlewares/auth.middleware.js';
import {studentUpload} from "../../middlewares/student.multer.js"
import { teacherUpload } from "../../middlewares/teacher.multer.js";
import { accountantUpload } from "../../middlewares/accountant.multer.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";

const router = express.Router();

router.get(
  "/getStudentDetailsByIdStudentSide",
  authMiddleware,
  checkPermission("view_one_student_profile"),
  getStudentDetailsByIdStudentSide,
);

router.get(
  "/getStudentAttendanceForStudentSide",
  authMiddleware,
  checkPermission("view_one_student_attendance"), 
  getStudentAttendanceForStudentSide
);

///////////////homework/////////////////////////////////////////////////////////////////
// Student route:
router.post(
  "/submitHomework",
  authMiddleware,
  checkPermission("submit_homework"),
  studentHomeworkUpload.single("attachment"), // single PDF, optional
  submitHomework,
);

router.get(
  "/getStudentHomeworkSubjectWise",
  authMiddleware,
  checkPermission("submit_homework"),
  getStudentHomeworkSubjectWise,
);

router.get(
  "/getMyNotifications",
  authMiddleware,
  checkPermission("notification.view"),
  getMyNotifications,
);

///////////////////////////student side fee payment/////////////////////////////
//get student fees same api call here
router.get(
  "/getStudentFeesStudentSide",
  authMiddleware,
  checkPermission("view_payments"),
  getStudentFeesStudentSide,
);

router.put(
  "/markAllAsRead",
  authMiddleware,
  checkPermission("notification.send"),
  markAllAsRead,
);



export default router;
