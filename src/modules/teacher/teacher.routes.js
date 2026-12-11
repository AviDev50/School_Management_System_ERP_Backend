import express from "express";
import {
  // login,
 // addTeacher 
 updateTeacher,
 getMyNotifications,
 createClassNotification,
 getTeacherByIdTeacherSide,
 getTeacherAttendanceForTeacherSide
} from "./teacher.controller.js";
import {authMiddleware, requireRole} from "../../middlewares/auth.middleware.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";

const router = express.Router();
router.put(
  '/updateTeacher',
  authMiddleware,
  requireRole('teacher'),
  checkPermission('edit_teacher'),
  updateTeacher
);

router.post(
  '/createClassNotification',
  authMiddleware,
  requireRole('teacher'),
  checkPermission('notification_send'),
  createClassNotification
);

router.get(
  '/getMyNotifications',
  authMiddleware,
  requireRole('teacher'),
  checkPermission('notification_view'),
  getMyNotifications
);

router.get(
  "/getTeacherByIdTeacherSide",
  authMiddleware,
  requireRole('teacher'),
  checkPermission("view_one_teacher_profile"),
  getTeacherByIdTeacherSide,
);

router.get(
  "/getTeacherAttendanceForTeacherSide",
  authMiddleware,
  requireRole('teacher'),
   checkPermission("view_one_teacher_attendance"),
  getTeacherAttendanceForTeacherSide
);

//router.post("/login", login);
// router.get("/getSchoolDetailsById/:id", verifyToken, getSchoolDetailsById);
//router.post("/addTeacher",addTeacher);

export default router
