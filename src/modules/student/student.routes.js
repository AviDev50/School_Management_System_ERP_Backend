import express from "express";
import {
  getStudentDetailsByIdStudentSide,
  getStudentAttendanceForStudentSide,
  submitHomework,
  getStudentHomeworkSubjectWise,
  getStudentFeesStudentSide,
  createFeeOrder,
  verifyFeePayment,
  createTransportOrder,
  verifyTransportPayment,
} from "./student.controller.js";
import {
  getMyNotifications,
  markAllAsRead,
} from "../inapp+pushnotification/pushnotification.controller.js";
import { 
  studentHomeworkUpload, 
} from "../../middlewares/homeworkUpload.middleware.js";
import { handleMulterError } from "../../middlewares/multerErrorHandler.middleware.js";
import { authMiddleware, requireRole } from "../../middlewares/auth.middleware.js";
import { studentUpload } from "../../middlewares/student.multer.js";
import { teacherUpload } from "../../middlewares/teacher.multer.js";
import { accountantUpload } from "../../middlewares/accountant.multer.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";

const router = express.Router();

router.get(
  "/getStudentDetailsByIdStudentSide",
  authMiddleware,
  requireRole("student"),
  checkPermission("view_one_student_profile"),
  getStudentDetailsByIdStudentSide,
);

router.get(
  "/getStudentAttendanceForStudentSide",
  authMiddleware,
  requireRole("student"),
  checkPermission("view_one_student_attendance"),
  getStudentAttendanceForStudentSide,
);

///////////////homework/////////////////////////////////////////////////////////////////
router.post(
  "/submitHomework",
  authMiddleware,
  requireRole("student"),
  checkPermission("submit_homework"),
  handleMulterError(studentHomeworkUpload),
  submitHomework,
);

router.get(
  "/getStudentHomeworkSubjectWise",
  authMiddleware,
  requireRole("student"),
  checkPermission("submit_homework"),
  getStudentHomeworkSubjectWise,
);

router.get(
  "/getMyNotifications",
  authMiddleware,
  checkPermission("notification_view"),
  getMyNotifications,
);

///////////////////////////student side fee payment/////////////////////////////
//get student fees same api call here
router.get(
  "/getStudentFeesStudentSide",
  authMiddleware,
 // checkPermission("view_payments"),
  getStudentFeesStudentSide,
);

router.put(
  "/markAllAsRead",
  authMiddleware,
  checkPermission("notification_view"),
  markAllAsRead,
);

 
// All routes require authentication + student role
// authMiddleware se req.user mein { user_id, school_id, role, student_id, class_id, section_id } aayega
 
// ─── ACADEMIC FEE PAYMENT ────────────────────────────────────────────────────
 
// Step 1: Razorpay order create karo (academic fee installment ke liye)
// Body: { student_fee_installment_id, fine_amount (optional) }
router.post(
  '/createFeeOrder',
  authMiddleware,
  requireRole("student"),
  //checkPermission('student.payment.create'),
 createFeeOrder
);
 
// Step 2: Payment verify karo aur DB update karo
// Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature, student_fee_installment_id, payment_id }
router.post(
  '/verifyFeePayment',
  authMiddleware,
  requireRole("student"),
  //checkPermission('student.payment.create'),
  verifyFeePayment
);
 
// ─── TRANSPORT FEE PAYMENT ───────────────────────────────────────────────────
 
// Step 1: Razorpay order create karo (transport installment ke liye)
// Body: { student_transport_installment_id, fine_amount (optional) }
router.post(
  '/createTransportOrder',
  authMiddleware,
  requireRole("student"),
  checkPermission('student.payment.create'),
  createTransportOrder
);
 
// Step 2: Transport payment verify karo
// Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature, student_transport_installment_id, payment_id }
router.post(
  '/verifyTransportPayment',
  authMiddleware,
  requireRole("student"),
  checkPermission('student.payment.create'),
  verifyTransportPayment
);
 

export default router;
