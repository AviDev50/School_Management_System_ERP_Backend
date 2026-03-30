import express from "express";
import {
  registerTeacher,
  registerStudent,
  registerAccountant,
  getTotalStudentsListBySchoolId,
  getTotalTeachersListBySchoolId,
  getTotalAccountantsListBySchoolId,
  createClass,
  updateClass,
  getAllClasses,
  deleteClass,
  createSection,
  updateSection,
  getAllSections,
  deleteSection,
  createSubject,
  updateSubject,
  getAllSubjects,
  deleteSubject,
  createTimetable,
  getTimetable,
  updateTimetable,
  deleteTimetable,
  getStudentById,
  getTeacherById,
  getAccountantById,
  updateStudent,
  updateTeacher,
  updateAccountant,
  deleteStudentById,
  deleteTeacherById,
  deleteAccountantById,
  createNotice,
  getNotices,
  getNoticeById,
  updateNotice,
  deleteNotice,
  //createStudentAttendance,
  createAllStudentAttendance,
  getAttendanceMarkingSheet,
  updateAllStudentAttendance,
  //getClassAttendanceByDates
  updateStudentAttendanceByAttendanceId,
  // getStudentAttendance,
  deleteStudentAttendance,
  createTeacherAttendance,
  updateTeacherAttendance,
  deleteTeacherAttendance,
  getTeacherAttendance,
  createAccountantAttendance,
  updateAccountantAttendance,
  getAccountantAttendance,
  deleteAccountantAttendance,
  getAllClassList,
  getAllStudentAttendanceByClassSection,
  createFeeHead,
  getAllFeeHeads,
  getFeeHeadById,
  updateFeeHead,
  deleteFeeHead,
  createFineRule,
  getAllFineRules,
  getFineRuleById,
  updateFineRule,
  deleteFineRule,
  createFee,
  getAllFees,
  getFeeById,
  collectFeePayment,
  deleteFee,
  getStudentFees,
  getAvailableFeesForClass,
  discontinueFee,
  createTeacherHomework,
  getHomeworks,
  getHomeworkById,
  getExamTypes,
  updateExamType,
  createExamType,
  deleteExamType,
  createExam,
  getExams,
  updateExam,
  deleteExam,
  createExamTimetable,
  updateExamTimetable,
  getExamTimetable,
  deleteExamTimetable,
  createExamMarks,
  getExamMarks,
  updateExamMarks,
  deleteExamMarks,
  getSchoolAdminProfile,
  createNotification,
  getMyNotifications,
  getUnreadCount,
  getNotificationById,
  markAsRead,
  markAllAsRead,
  updateNotification,
  deleteNotification,
  getNotificationRecipients,
  getSentNotifications,
  saveDeviceToken,
  subscribeUserToTopics,
  getAllPermissions,
  getRolePermissions,
  assignRolePermissions,
  removeRolePermission,
  getUsersByRole,
  getUserPermissions,
  saveUserPermissions,
  getStudentDetailsById,
  createCoScholasticGrade,
  getCoScholasticGrades,
  updateCoScholasticGrade,
  deleteCoScholasticGrade,
  generateMarksheet,
  generateAdmitCard,
  createRoute,
  updateRoute,
  deleteRoute,
  getRoutes,
  createStop,
  updateStop,
  getStops,
  deleteStop,
  assignStudentTransport,
  discontinueStudentTransport,
  getStudentTransport,
  getRouteStudents,
  getDashboardStats,
  getAcademicYears
  // createNotificationWithPush
} from "./schooladmin.controller.js";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { studentUpload } from "../../middlewares/student.multer.js";
import { teacherUpload } from "../../middlewares/teacher.multer.js";
import { accountantUpload } from "../../middlewares/accountant.multer.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";
import { teacherHomeworkUpload } from "../../middlewares/homework.multer.js";

const router = express.Router();
// here we add Student with images
// router.post(
//   "/registerStudent",
//   authMiddleware,
//   checkRole(["school_admin"]),
//   studentUpload,
//   registerStudent
// );

router.post(
  "/registerStudent",
  authMiddleware,
  checkPermission("add_student"), //added Permission check here
  studentUpload,
  registerStudent,
);

// here we add Teacher with images
router.post(
  "/registerTeacher",
  authMiddleware,
  checkPermission("add_teacher"),
  teacherUpload,
  registerTeacher,
);

// here we add Accountant with images
router.post(
  "/registerAccountant",
  authMiddleware,
  checkPermission("add_accountant"),
  accountantUpload,
  registerAccountant,
);

router.get(
  "/getTotalStudentsListBySchoolId",
  authMiddleware,
  checkPermission("view_students"),
  getTotalStudentsListBySchoolId,
);

router.get(
  "/getTotalTeachersListBySchoolId",
  authMiddleware,
  checkPermission("view_teachers"),
  getTotalTeachersListBySchoolId,
);

router.get(
  "/getTotalAccountantsListBySchoolId",
  authMiddleware,
  checkPermission("view_accountants"),
  getTotalAccountantsListBySchoolId,
);

router.get(
  "/getStudentById",
  authMiddleware,
  checkPermission("view_students"),
  getStudentById,
);

router.get(
  "/getStudentDetailsById",
  authMiddleware,
  checkPermission("view_students"),
  getStudentDetailsById,
);

router.get(
  "/getTeacherById",
  authMiddleware,
  checkPermission("view_teachers"),
  getTeacherById,
);

router.get(
  "/getAccountantById",
  authMiddleware,
  checkPermission("view_accountants"),
  getAccountantById,
);

router.post(
  "/createClass",
  authMiddleware,
  checkPermission("manage_classes"),
  createClass,
);

router.put(
  "/updateClass",
  authMiddleware,
  checkPermission("manage_classes"),
  updateClass,
);

router.get(
  "/getAllClasses",
  authMiddleware,
  checkPermission("manage_classes"),
  getAllClasses,
);

router.delete(
  "/deleteClass",
  authMiddleware,
  checkPermission("manage_classes"),
  deleteClass,
);

router.post(
  "/createSection",
  authMiddleware,
  checkPermission("manage_classes"),
  createSection,
);

//best way layered architecture
router.put(
  "/updateSection",
  authMiddleware,
  checkPermission("manage_classes"),
  updateSection,
);

router.get(
  "/getAllSections",
  authMiddleware,
  checkPermission("manage_classes"),
  getAllSections,
);

router.delete(
  "/deleteSection",
  authMiddleware,
  checkPermission("manage_classes"),
  deleteSection,
);

router.post(
  "/createSubject",
  authMiddleware,
  checkPermission("manage_classes"),
  createSubject,
);

router.put(
  "/updateSubject",
  authMiddleware,
  checkPermission("manage_classes"),
  updateSubject,
);

router.get(
  "/getAllSubjects",
  authMiddleware,
  checkPermission("manage_classes"),
  getAllSubjects,
);

router.delete(
  "/deleteSubject",
  authMiddleware,
  checkPermission("manage_classes"),
  deleteSubject,
);

router.post(
  "/createTimetable",
  authMiddleware,
  checkPermission("manage_classes"),
  createTimetable,
);

router.put(
  "/updateTimetable",
  authMiddleware,
  checkPermission("manage_classes"),
  updateTimetable,
);

router.get(
  "/getTimetable",
  authMiddleware,
  checkPermission("manage_classes"),
  getTimetable,
);

router.delete(
  "/deleteTimetable",
  authMiddleware,
  checkPermission("manage_classes"),
  deleteTimetable,
);

router.put(
  "/updateStudent",
  authMiddleware,
  checkPermission("edit_student"),
  studentUpload,
  updateStudent,
);

router.put(
  "/updateTeacher",
  authMiddleware,
  checkPermission("edit_teacher"),
  teacherUpload,
  updateTeacher,
);

router.put(
  "/updateAccountant",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  updateAccountant,
);

router.delete(
  "/deleteStudentById",
  authMiddleware,
  checkPermission("edit_student"),
  accountantUpload,
  deleteStudentById,
);

router.delete(
  "/deleteTeacherById",
  authMiddleware,
  checkPermission("edit_teacher"),
  accountantUpload,
  deleteTeacherById,
);

router.delete(
  "/deleteAccountantById",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  deleteAccountantById,
);

router.post(
  "/createNotice",
  authMiddleware,
  checkPermission("edit_accountants"),
  createNotice,
);

router.get(
  "/getNotices",
  authMiddleware,
  checkPermission("edit_accountants"),
  getNotices,
);

router.get(
  "/getNoticeById",
  authMiddleware,
  checkPermission("edit_accountants"),
  getNoticeById,
);

router.put(
  "/updateNotice",
  authMiddleware,
  checkPermission("edit_accountants"),
  updateNotice,
);

router.delete(
  "/deleteNotice",
  authMiddleware,
  checkPermission("edit_accountants"),
  deleteNotice,
);

// router.post(
//   "/createStudentAttendance",
//   authMiddleware,
//   checkPermission("edit_accountants"),
//   createStudentAttendance
// );

//for bulk student attendance creation we need this api s
router.post(
  "/createAllStudentAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  createAllStudentAttendance,
);

router.put(
  "/updateAllStudentAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  updateAllStudentAttendance,
);

router.get(
  "/getAttendanceMarkingSheet",
  authMiddleware,
  checkPermission("edit_accountants"),
  getAttendanceMarkingSheet,
);

//for bulk student attendance update we need this api
//   router.put(
//   "/updateAllStudentAttendance",
//   authMiddleware,
//   checkPermission("edit_accountants"),
//   updateAllStudentAttendance
// );

//for getting student attendance by date
//   router.post(
//   "/getStudentAttendanceByDate",
//   authMiddleware,
//   checkPermission("edit_accountants"),
//   getClassAttendanceByDate
// );

//also 1 more api - getStudentAttendanceMonthly so create in phase 2
//also 1 more api - getStudentAttendanceDashboard so create in phase 2

router.put(
  "/updateStudentAttendanceByAttendanceId",
  authMiddleware,
  checkPermission("edit_accountants"),
  updateStudentAttendanceByAttendanceId,
);

// router.get(
//   "/getStudentAttendance",
//   authMiddleware,
//   checkPermission("edit_accountants"),
//   getStudentAttendance
// );

router.delete(
  "/deleteStudentAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  deleteStudentAttendance,
);

router.post(
  "/createTeacherAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  createTeacherAttendance,
);

router.put(
  "/updateTeacherAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  updateTeacherAttendance,
);

router.get(
  "/getTeacherAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  getTeacherAttendance,
);

router.delete(
  "/deleteTeacherAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  deleteTeacherAttendance,
);

router.post(
  "/createAccountantAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  createAccountantAttendance,
);

router.put(
  "/updateAccountantAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  updateAccountantAttendance,
);

router.get(
  "/getAccountantAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  getAccountantAttendance,
);

router.delete(
  "/deleteAccountantAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  deleteAccountantAttendance,
);

router.get(
  "/getAllClassList",
  authMiddleware,
  checkPermission("edit_accountants"),
  getAllClassList,
);

router.get(
  "/getAllStudentAttendanceByClassSection",
  authMiddleware,
  checkPermission("edit_accountants"),
  getAllStudentAttendanceByClassSection,
);

router.get(
  "/getAllStudentAttendanceByClassSection",
  authMiddleware,
  checkPermission("edit_accountants"),
  getAllStudentAttendanceByClassSection,
);

router.post(
  "/createFeeHead",
  authMiddleware,
  checkPermission("edit_accountants"),
  createFeeHead,
);

router.get(
  "/getAllFeeHeads",
  authMiddleware,
  checkPermission("edit_accountants"),
  getAllFeeHeads,
);

router.get(
  "/getFeeHeadById",
  authMiddleware,
  checkPermission("edit_accountants"),
  getFeeHeadById,
);

router.put(
  "/updateFeeHead",
  authMiddleware,
  checkPermission("edit_accountants"),
  updateFeeHead,
);

router.delete(
  "/deleteFeeHead",
  authMiddleware,
  checkPermission("edit_accountants"),
  deleteFeeHead,
);

router.post(
  "/createFineRule",
  authMiddleware,
  checkPermission("edit_accountants"),
  createFineRule,
);

router.get(
  "/getAllFineRules",
  authMiddleware,
  checkPermission("edit_accountants"),
  getAllFineRules,
);

router.get(
  "/getFineRuleById",
  authMiddleware,
  checkPermission("edit_accountants"),
  getFineRuleById,
);

router.put(
  "/updateFineRule",
  authMiddleware,
  checkPermission("edit_accountants"),
  updateFineRule,
);

router.delete(
  "/deleteFineRule",
  authMiddleware,
  checkPermission("edit_accountants"),
  deleteFineRule,
);

router.post(
  "/createFee",
  authMiddleware,
  checkPermission("manage_fees"),
  createFee,
);

router.get(
  "/getAllFees",
  authMiddleware,
  checkPermission("manage_fees"),
  getAllFees,
);

router.get(
  "/getFeeById",
  authMiddleware,
  checkPermission("manage_fees"),
  getFeeById,
);

router.delete(
  "/deleteFee",
  authMiddleware,
  checkPermission("manage_fees"),
  deleteFee,
);

router.get(
  "/getStudentFees",
  authMiddleware,
  checkPermission("manage_fees"),
  getStudentFees,
);

//receipt generated from here
router.post(
  "/collectFeePayment",
  authMiddleware,
  checkPermission("manage_fees"),
  collectFeePayment,
);

router.get(
  "/getAvailableFeesForClass",
  authMiddleware,
  checkPermission("manage_fees"),
  getAvailableFeesForClass,
);

router.post(
  "/discontinueFee",
  authMiddleware,
  checkPermission("manage_fees"),
  discontinueFee,
);

// // Get payment by ID for receipt generation
// router.get(
//   '/:payment_id',
//   authMiddleware,
//   checkPermission('view_payments'),
//   paymentController.getPaymentById
// );

///////////////////////////homework///////////////////////////////////////

router.get(
  "/getExamTypes",
  authMiddleware,
  checkPermission("manage_fees"),
  getExamTypes,
);

router.put(
  "/updateExamType",
  authMiddleware,
  checkPermission("manage_fees"),
  updateExamType,
);

router.delete(
  "/deleteExamType",
  authMiddleware,
  checkPermission("manage_fees"),
  deleteExamType,
);

router.post(
  "/createExamType",
  authMiddleware,
  checkPermission("manage_fees"),
  createExamType,
);

router.post(
  "/createExam",
  authMiddleware,
  checkPermission("manage_fees"),
  createExam,
);

router.get(
  "/getExams",
  authMiddleware,
  checkPermission("manage_fees"),
  getExams,
);

router.put(
  "/updateExam/:exam_id",
  authMiddleware,
  checkPermission("manage_fees"),
  updateExam,
);

router.delete(
  "/deleteExam",
  authMiddleware,
  checkPermission("manage_fees"),
  deleteExam,
);

router.post(
  "/createExamTimetable",
  authMiddleware,
  checkPermission("manage_fees"),
  createExamTimetable,
);

router.get(
  "/getExamTimetable",
  authMiddleware,
  checkPermission("manage_fees"),
  getExamTimetable,
);

router.put(
  "/updateExamTimetable",
  authMiddleware,
  checkPermission("manage_fees"),
  updateExamTimetable,
);

router.delete(
  "/deleteExamTimetable",
  authMiddleware,
  checkPermission("manage_fees"),
  deleteExamTimetable,
);

router.post(
  "/createExamMarks",
  authMiddleware,
  checkPermission("manage_fees"),
  createExamMarks,
);

router.get(
  "/getExamMarks",
  authMiddleware,
  checkPermission("manage_fees"),
  getExamMarks,
);

router.put(
  "/updateExamMarks",
  authMiddleware,
  checkPermission("manage_fees"),
  updateExamMarks,
);

router.delete(
  "/deleteExamMarks",
  authMiddleware,
  checkPermission("manage_fees"),
  deleteExamMarks,
);

router.get(
  "/getSchoolAdminProfile",
  authMiddleware,
  checkPermission("view_school_profile"),
  getSchoolAdminProfile,
);

///////////////////in-app notifications////////////////////////////

router.post(
  "/createNotification",
  authMiddleware,
  checkPermission("notification.send"),
  createNotification,
);

// Get all notifications for logged-in user (with optional ID for single notification)
// GET /api/notifications/my-notifications (all notifications with unread_count)
// GET /api/notifications/my-notifications?id=123 (single notification by ID)
router.get(
  "/getMyNotifications/:id",
  authMiddleware,
  checkPermission("notification.send"),
  getMyNotifications,
);

//// Get unread count for logged-in user
router.get(
  "/getUnreadCount",
  authMiddleware,
  checkPermission("notification.send"),
  getUnreadCount,
);

//// Get single notification by ID
router.get(
  "/getNotificationById/:id",
  authMiddleware,
  checkPermission("notification.send"),
  getNotificationById,
);

// Mark notification as read
router.put(
  "/markAsRead/:id",
  authMiddleware,
  checkPermission("notification.send"),
  markAsRead,
);

// Mark all notifications as read
router.put(
  "/markAllAsRead",
  authMiddleware,
  checkPermission("notification.send"),
  markAllAsRead,
);

// Update notification (only title/description/status)
router.put(
  "/updateNotification/:id",
  authMiddleware,
  checkPermission("notification.send"),
  updateNotification,
);

//we doing soft delete , ,only updated deleted_at
router.delete(
  "/deleteNotification",
  authMiddleware,
  checkPermission("notification.delete"),
  deleteNotification,
);

// Get notification recipients (admin view)
router.get(
  "/getNotificationRecipients/:id",
  authMiddleware,
  checkPermission("notification.send"),
  getNotificationRecipients,
);

//// Get sent notifications (by sender)
router.get(
  "/getSentNotifications",
  authMiddleware,
  checkPermission("notification.send"),
  getSentNotifications,
);

///////////////////////////push notification//////////////////////////////////////////
router.post(
  "/saveDeviceToken",
  authMiddleware,
  checkPermission("notification.send"),
  saveDeviceToken,
);

router.post(
  "/subscribeUserToTopics",
  authMiddleware,
  checkPermission("notification.send"),
  subscribeUserToTopics,
);

// router.post(
//   "/createNotificationWithPush",
//   authMiddleware,
//   checkPermission("notification.send"),
//   createNotificationWithPush,
// );

/////////////////////////role-permissions/////////////////////////////////////////////////////////////
router.get(
  "/getAllPermissions",
  authMiddleware,
  checkPermission("manage_permissions"),
  getAllPermissions,
);

router.get(
  "/getRolePermissions/:role",
  authMiddleware,
  checkPermission("manage_permissions"),
  getRolePermissions,
);

router.post(
  "/assignRolePermissions",
  authMiddleware,
  checkPermission("manage_permissions"),
  assignRolePermissions,
);

router.post(
  "/removeRolePermission",
  authMiddleware,
  checkPermission("manage_permissions"),
  removeRolePermission,
);

router.get(
  "/getUsersByRole/:role",
  authMiddleware,
  checkPermission("manage_permissions"),
  getUsersByRole,
);
router.get(
  "/getUserPermissions/:user_id/permissions",
  authMiddleware,
  checkPermission("manage_permissions"),
  getUserPermissions,
);
router.post(
  "/saveUserPermissions",
  authMiddleware,
  checkPermission("manage_permissions"),
  saveUserPermissions,
);

///////////////////////////homework//////////////////////////////////
router.post(
  "/createTeacherHomework",
  authMiddleware,
  checkPermission("teacher_create_homework"),
  teacherHomeworkUpload.single("attachment"), // single PDF, optional
  createTeacherHomework,
);

router.get(
  "/getHomeworks",
  authMiddleware,
  checkPermission("teacher_create_homework"),
  getHomeworks,
);

router.get(
  "/getHomeworkById",
  authMiddleware,
  checkPermission("teacher_create_homework"),
  getHomeworkById,
);

////////////////////////////Co-scholastic api with marksheet generation api//////////////////////////////////////
router.post(
  "/createCoScholasticGrade",
  authMiddleware,
  checkPermission("teacher_create_homework"),
  createCoScholasticGrade,
);

router.get(
  "/getCoScholasticGrades",
  authMiddleware,
  checkPermission("teacher_create_homework"),
  getCoScholasticGrades,
);

router.put(
  "/updateCoScholasticGrade/:grade_id",
  authMiddleware,
  checkPermission("teacher_create_homework"),
  updateCoScholasticGrade,
);

router.delete(
  "/deleteCoScholasticGrade/:grade_id",
  authMiddleware,
  checkPermission("teacher_create_homework"),
  deleteCoScholasticGrade,
);

router.get(
  "/generateMarksheet",
  authMiddleware,
  checkPermission("teacher_create_homework"),
  generateMarksheet,
);

router.get(
  "/generateAdmitCard",
  authMiddleware,
  checkPermission("teacher_create_homework"),
  generateAdmitCard,
);

//////////////////////////////////////Transport fee/////////////////////////////////////
router.post(
  "/createRoute",
  authMiddleware,
  checkPermission("manage_school_settings"),
  createRoute,
);

router.put(
  "/updateRoute",
  authMiddleware,
  checkPermission("manage_school_settings"),
  updateRoute,
);

router.delete(
  "/deleteRoute",
  authMiddleware,
  checkPermission("manage_school_settings"),
  deleteRoute,
);

router.get(
  "/getRoutes",
  authMiddleware,
  checkPermission("manage_school_settings"),
  getRoutes,
);

router.post(
  "/createStop",
  authMiddleware,
  checkPermission("manage_school_settings"),
  createStop,
);

router.put(
  "/updateStop",
  authMiddleware,
  checkPermission("manage_school_settings"),
  updateStop,
);

router.delete(
  "/deleteStop",
  authMiddleware,
  checkPermission("manage_school_settings"),
  deleteStop,
);

router.get(
  "/getStops",
  authMiddleware,
  checkPermission("manage_school_settings"),
  getStops,
);

router.post(
  "/assignStudentTransport",
  authMiddleware,
  checkPermission("manage_school_settings"),
  assignStudentTransport,
);

router.put(
  "/discontinueStudentTransport",
  authMiddleware,
  checkPermission("manage_school_settings"),
  discontinueStudentTransport,
);

router.get(
  "/getStudentTransport",
  authMiddleware,
  checkPermission("manage_school_settings"),
  getStudentTransport,
);

router.get(
  "/getRouteStudents",
  authMiddleware,
  checkPermission("manage_school_settings"),
  getRouteStudents,
);

router.get(
  "/getDashboardStats",
  authMiddleware,
  checkPermission("manage_school_settings"),
  getDashboardStats,
);

router.get(
  "/getAcademicYears",
  authMiddleware,
  checkPermission("manage_school_settings"),
  getAcademicYears,
);



export default router;
