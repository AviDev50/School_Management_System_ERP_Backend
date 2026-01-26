import express from "express";
import {
  // login,
 // addTeacher 
 updateTeacher,
 getMyNotifications,
 createClassNotification
} from "./teacher.controller.js";
import {authMiddleware,checkRole} from "../../middlewares/auth.middleware.js";

const router = express.Router();
router.put(
  '/updateTeacher',
  authMiddleware,
  checkRole(['school_admin']),
  updateTeacher
);

router.put(
  '/createClassNotification',
  authMiddleware,
  checkRole(['school_admin']),
  createClassNotification
);

router.put(
  '/getMyNotifications',
  authMiddleware,
  checkRole(['school_admin']),
  getMyNotifications
);



//router.post("/login", login);
// router.get("/getSchoolDetailsById/:id", verifyToken, getSchoolDetailsById);
//router.post("/addTeacher",addTeacher);

export default router
