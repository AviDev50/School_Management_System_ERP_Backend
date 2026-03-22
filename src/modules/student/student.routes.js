import express from "express";
import {
  getStudentDetailsByIdStudentSide,
  getStudentAttendanceForStudentSide,
  submitHomework,
  getStudentHomeworkSubjectWise,
  initiatePayment,
  verifyPayment,
  getPaymentHistory,
  handleWebhook,
  getStudentFeesStudentSide,
} from "./student.controller.js";
import {
  getMyNotifications
} from "../schooladmin/schooladmin.controller.js"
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
  checkPermission("submit_homework"),
  getStudentDetailsByIdStudentSide,
);

router.get(
  "/getStudentAttendanceForStudentSide",
  authMiddleware,
  checkPermission("view_students"), 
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

///////////////////////////student side fee payment/////////////////////////////
//get student fees same api call here
router.get(
  "/getStudentFeesStudentSide",
  authMiddleware,
  checkPermission("view_payments"),
  getStudentFeesStudentSide,
);

router.post(
  "/initiatePayment",
  authMiddleware,
  checkPermission("submit_homework"),
  initiatePayment,
);

router.post(
  "/verifyPayment",
  authMiddleware,
  checkPermission("submit_homework"),
  verifyPayment,
);

//payment receipt generate from here
router.get(
  "/getPaymentHistory",
  authMiddleware,
  checkPermission("submit_homework"),
  getPaymentHistory,
);

// NO authMiddleware - Razorpay directly calls this , not added in server
router.post(
  "/webhook",
  handleWebhook
);

////////////////////////////////////student side api reuse from school admin/////////////////////////////////

router.get(
  "/getMyNotifications",
  authMiddleware,
  checkPermission("notification.view"),
  getMyNotifications,
);








export default router;
