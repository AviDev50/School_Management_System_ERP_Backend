import { Router } from "express";
import schooladmin from "../modules/schooladmin/schooladmin.routes.js";
import superAdmin from "../modules/superadmin/superadmin.routes.js";
import student from "../modules/student/student.routes.js";
import teacher from "../modules/teacher/teacher.routes.js";
import accountant from "../modules/accountant/accountant.routes.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import studentImport from "../modules/studentImport/studentImport.routes.js";
import notification from "../modules/inapp+pushnotification/pushnotification.routes.js";
import permission from "../modules/role+userPermission/permission.routes.js";
import cms from "../modules/cms/cms.routes.js";
import certificates from "../modules/certificates/certificate.routes.js";
const router = Router();

// router.use("/schooladmin", schooladmin);
// router.use("/superAdmin", superAdmin);
// router.use("/student", student);
// router.use("/teacher", teacher);
// router.use("/accountant", accountant);
//router.use("/authorization", authRoutes);

//Direct module routes
router.use("/schooladmin", schooladmin);
router.use("/superAdmin", superAdmin);
router.use("/student", student);
router.use("/teacher", teacher);
router.use("/accountant", accountant);
router.use("/studentImport", studentImport);
router.use("/notification", notification);
router.use("/permission", permission);
router.use("/cms", cms);
router.use("/certificates", certificates);
//  router.use("/accountant",authMiddleware,checkRole(["accountant"]), accountant);

export default router;
