import express from "express";
import {
  // login,
 // addTeacher 
 updateTeacher,
//  getMyNotifications,
 createClassNotification,
 getTeacherByIdTeacherSide,
 getTeacherAttendanceForTeacherSide
} from "./teacher.controller.js";
import {authMiddleware} from "../../middlewares/auth.middleware.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";
import { getAllClasses,getMyNotifications } from "../schooladmin/schooladmin.controller.js";

const router = express.Router();
router.put(
  '/updateTeacher',
  authMiddleware,
  checkPermission('add_student'),
  updateTeacher
);

router.post(
  '/createClassNotification',
  authMiddleware,
  checkPermission('add_student'),
  createClassNotification
);

// router.get(
//   '/getMyNotifications',
//   authMiddleware,
//   checkPermission('add_student'),
//   getMyNotifications
// );

router.get(
  "/getTeacherByIdTeacherSide",
  authMiddleware,
  checkPermission("view_teachers"),
  getTeacherByIdTeacherSide,
);

router.get(
  "/getTeacherAttendanceForTeacherSide",
  authMiddleware,
   checkPermission("view_teachers"),
  getTeacherAttendanceForTeacherSide
);

router.get(
  "/getMyNotifications",
  authMiddleware,
  checkPermission("notification.view"),
  getMyNotifications,
);


//router.post("/login", login);
// router.get("/getSchoolDetailsById/:id", verifyToken, getSchoolDetailsById);
//router.post("/addTeacher",addTeacher);

export default router
