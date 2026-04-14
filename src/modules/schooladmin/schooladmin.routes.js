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
  getAllClassList,
  createStudentAttendance,
  getAttendanceMarkingSheet,
  createAllStudentAttendance,
  updateStudentAttendanceByAttendanceId,
  updateAllStudentAttendance,
  getStudentAttendance,
  deleteStudentAttendance,
  createTeacherAttendance,
  updateTeacherAttendance,
  deleteTeacherAttendance,
  getTeacherAttendance,
  createAccountantAttendance,
  updateAccountantAttendance,
  getAccountantAttendance,
  deleteAccountantAttendance,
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
  deleteFee,
  getStudentFees,
  collectFeePayment,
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
  getStudentDetailsById,
  getAllPermissions,
  getRolePermissions,
  assignRolePermissions,
  removeRolePermission,
  getUsersByRole,
  getUserPermissions,
  saveUserPermissions,
  createTeacherHomework,
  getHomeworks,
  getHomeworkById,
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
  getAllTransportStudents,
  discontinueFee,
  getAcademicYears
} from "./schooladmin.controller.js";
import {authMiddleware} from "../../middlewares/auth.middleware.js";
import {studentUpload} from "../../middlewares/student.multer.js"
import { teacherUpload } from "../../middlewares/teacher.multer.js";
import { accountantUpload } from "../../middlewares/accountant.multer.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";
import { 
  teacherHomeworkUpload, 
} from "../../middlewares/homework.multer.js";

const router = express.Router();

router.post('/registerStudent', 
  authMiddleware, 
  checkPermission('add_student'),
  studentUpload, 
  registerStudent
);

router.post("/registerTeacher",
  authMiddleware,
 checkPermission('add_teacher'),
  teacherUpload,
  registerTeacher
);

router.post("/registerAccountant",
  authMiddleware,
 checkPermission('add_accountant'),
  accountantUpload,
  registerAccountant
);

router.get("/getTotalStudentsListBySchoolId",authMiddleware,
 checkPermission('view_all_student'),
getTotalStudentsListBySchoolId);

router.get("/getTotalTeachersListBySchoolId",authMiddleware,
 checkPermission('view_all_teacher'),
getTotalTeachersListBySchoolId);

 router.get("/getTotalAccountantsListBySchoolId",authMiddleware,
 checkPermission('view_accountants'),
 getTotalAccountantsListBySchoolId);

router.get("/getStudentById/:student_id",authMiddleware,
 checkPermission('view_all_student'),getStudentById);

 router.get("/getTeacherById",authMiddleware,
 checkPermission('view_all_teacher'),getTeacherById);

 router.get("/getAccountantById",authMiddleware,
 checkPermission('view_accountants'),getAccountantById);

router.post(
  "/createClass",
 authMiddleware,
 checkPermission('manage_classes'),
  createClass
);

router.put(
  "/updateClass",
  authMiddleware,
  checkPermission('manage_classes'),
  updateClass
);

router.get(
  "/getAllClasses",
  authMiddleware,
  checkPermission('view_classes'),
  getAllClasses
);

router.delete(
  "/deleteClass",
  authMiddleware,
  checkPermission('manage_classes'),
  deleteClass
);

router.post(
  "/createSection",
  authMiddleware,
  checkPermission('manage_classes'),
  createSection
);

router.put(
  "/updateSection",
  authMiddleware,
 checkPermission('manage_classes'),
  updateSection
);

router.get(
  "/getAllSections",
  authMiddleware,
  checkPermission('view_classes'),
  getAllSections
);

router.delete(
  "/deleteSection",
  authMiddleware,
  checkPermission('manage_classes'),
  deleteSection
);

router.post(
  "/createSubject",
  authMiddleware,
  checkPermission('view_subjects'),
  createSubject
);

router.put(
  "/updateSubject",
  authMiddleware,
 checkPermission('view_subjects'),
  updateSubject
);

router.get(
  "/getAllSubjects",
  authMiddleware,
  checkPermission('view_subjects'),
  getAllSubjects
);

router.delete(
  "/deleteSubject",
  authMiddleware,
  checkPermission('view_subjects'),
  deleteSubject
);

router.post(
  "/createTimetable",
  authMiddleware,
  checkPermission('manage_timetable'),
  createTimetable
);

router.put(
  "/updateTimetable",
  authMiddleware,
  checkPermission('manage_timetable'),
  updateTimetable
);

router.get(
  "/getTimetable",
  authMiddleware,
  checkPermission('view_timetable'),
  getTimetable
);

router.delete(
  "/deleteTimetable",
  authMiddleware,
  checkPermission('manage_timetable'),
  deleteTimetable
);

router.put(
  "/updateStudent",
  authMiddleware,
  checkPermission("edit_student"),
  studentUpload,
  updateStudent
);

router.put(
  "/updateTeacher",
  authMiddleware,
  checkPermission("edit_teacher"),
  teacherUpload,
  updateTeacher
);

router.put(
  "/updateAccountant",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  updateAccountant
);

router.delete(
  "/deleteStudentById",
  authMiddleware,
  checkPermission("edit_student"),
  accountantUpload,
  deleteStudentById
);

router.delete(
  "/deleteTeacherById",
  authMiddleware,
  checkPermission("edit_teacher"),
  accountantUpload,
  deleteTeacherById
);

router.delete(
  "/deleteAccountantById",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  deleteAccountantById
);

router.get(
  "/getAllClassList",
  authMiddleware,
  checkPermission("view_classes"),
  accountantUpload,
  getAllClassList
);

router.post(
  "/createStudentAttendance",
  authMiddleware,
  checkPermission("mark_student_attendance"),
  accountantUpload,
  createStudentAttendance
);

  router.get(
  "/getAttendanceMarkingSheet",
  authMiddleware,
  checkPermission("mark_student_attendance"),
  accountantUpload,
  getAttendanceMarkingSheet
);

//for bulk student attendance creation we need this api
  router.post(
  "/createAllStudentAttendance",
  authMiddleware,
  checkPermission("mark_student_attendance"),
  accountantUpload,
  createAllStudentAttendance
);

  router.put(
  "/updateAllStudentAttendance",
  authMiddleware,
  checkPermission("mark_student_attendance"),
  accountantUpload,
  updateAllStudentAttendance
);

router.put(
  "/updateStudentAttendanceByAttendanceId",
  authMiddleware,
  checkPermission("mark_student_attendance"),
  accountantUpload,
  updateStudentAttendanceByAttendanceId
);

router.get(
  "/getStudentAttendance",
  authMiddleware,
  checkPermission("mark_student_attendance"),
  accountantUpload,
  getStudentAttendance
);

router.delete(
  "/deleteStudentAttendance",
  authMiddleware,
  checkPermission("mark_student_attendance"),
  accountantUpload,
  deleteStudentAttendance
);

router.post(
  "/createTeacherAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  createTeacherAttendance
);

router.put(
  "/updateTeacherAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  updateTeacherAttendance
);

router.get(
  "/getTeacherAttendance",
  authMiddleware,
  checkPermission("view_one_teacher_attendance"),
  accountantUpload,
  getTeacherAttendance
);

router.delete(
  "/deleteTeacherAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  deleteTeacherAttendance
);

router.post(
  "/createAccountantAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  createAccountantAttendance
);

router.put(
  "/updateAccountantAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  updateAccountantAttendance
);

router.get(
  "/getAccountantAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  getAccountantAttendance
);

router.delete(
  "/deleteAccountantAttendance",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  deleteAccountantAttendance
);

router.get(
  "/getAllStudentAttendanceByClassSection",
  authMiddleware,
  checkPermission("edit_accountants"),
  accountantUpload,
  getAllStudentAttendanceByClassSection
);


router.post(
  "/createFeeHead",
  authMiddleware,
  checkPermission("edit_accountants"),
  createFeeHead
);

router.get(
  "/getAllFeeHeads",
  authMiddleware,
  checkPermission("edit_accountants"),
  getAllFeeHeads
);

router.get(
  "/getFeeHeadById",
  authMiddleware,
  checkPermission("edit_accountants"),
  getFeeHeadById
);

router.put(
  "/updateFeeHead",
  authMiddleware,
  checkPermission("edit_accountants"),
  updateFeeHead
);

router.delete(
  "/deleteFeeHead",
  authMiddleware,
  checkPermission("edit_accountants"),
  deleteFeeHead
);

router.post(
  "/createFineRule",
  authMiddleware,
  checkPermission("edit_accountants"),
  createFineRule
);

router.get(
  "/getAllFineRules",
  authMiddleware,
  checkPermission("edit_accountants"),
  getAllFineRules
);

router.get(
  "/getFineRuleById",
  authMiddleware,
  checkPermission("edit_accountants"),
  getFineRuleById
);

router.put(
  "/updateFineRule",
  authMiddleware,
  checkPermission("edit_accountants"),
  updateFineRule
);

router.delete(
  "/deleteFineRule",
  authMiddleware,
  checkPermission("edit_accountants"),
  deleteFineRule
);


router.post(
  "/createFee",
  authMiddleware,
  checkPermission('manage_fees'),
  createFee
);

router.get(
  "/getAllFees",
  authMiddleware,
  checkPermission('manage_fees'),
  getAllFees
);

router.delete(
  "/deleteFee",
  authMiddleware,
  checkPermission('manage_fees'),
  deleteFee
);

router.get(
  "/getStudentFees",
  authMiddleware,
  checkPermission('manage_fees'),
  getStudentFees
);

router.get(
  "/getExamTypes",
  authMiddleware,
  checkPermission("manage_fees"),
  getExamTypes
);

router.put(
  "/updateExamType",
  authMiddleware,
  checkPermission("manage_fees"),
  updateExamType
);

router.delete(
  "/deleteExamType",
  authMiddleware,
  checkPermission("manage_fees"),
  deleteExamType
);

router.post(
  "/createExamType",
  authMiddleware,
  checkPermission("manage_fees"),
  createExamType
);

router.post(
  "/createExam",
  authMiddleware,
  checkPermission("create_exam"),
  createExam,
);

router.get(
  "/getExams",
  authMiddleware,
  checkPermission("view_exam"),
  getExams,
);

router.put(
  "/updateExam",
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
  createExamTimetable
);

router.get(
  "/getExamTimetable",
  authMiddleware,
  checkPermission("view_timetable"),
  getExamTimetable
);

router.put(
  "/updateExamTimetable",
  authMiddleware,
  checkPermission("manage_fees"),
  updateExamTimetable
);

router.delete(
  "/deleteExamTimetable",
  authMiddleware,
  checkPermission("manage_fees"),
  deleteExamTimetable
);

router.post(
  "/createExamMarks",
  authMiddleware,
  checkPermission("manage_exam_marks"),
  createExamMarks
);

router.get(
  "/getExamMarks",
  authMiddleware,
  checkPermission("manage_exam_marks"),
  getExamMarks
);

router.put(
  "/updateExamMarks",
  authMiddleware,
  checkPermission("manage_exam_marks"),
  updateExamMarks
);

router.delete(
  "/deleteExamMarks",
  authMiddleware,
  checkPermission("manage_exam_marks"),
  deleteExamMarks
);

router.get(
  "/getSchoolAdminProfile",
  authMiddleware,
  checkPermission("view_all_student"),
  getSchoolAdminProfile
);

router.get(
  "/getStudentDetailsById",
  authMiddleware,
  checkPermission("view_all_student"),
  getStudentDetailsById,
);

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

router.post(
  "/collectFeePayment",
  authMiddleware,
  checkPermission("manage_fees"),
  collectFeePayment,
);

router.post(
  "/discontinueFee",
  authMiddleware,
  checkPermission("manage_fees"),
  discontinueFee,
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
  checkPermission("view_hw_from_student"),
  getHomeworks,
);

router.get(
  "/getHomeworkById",
  authMiddleware,
  checkPermission("view_hw_from_student"),
  getHomeworkById,
);

////////////////////////////Co-scholastic api with marksheet generation api//////////////////////////////////////
router.post(
  "/createCoScholasticGrade",
  authMiddleware,
  checkPermission("manage_exam_marks"),
  createCoScholasticGrade,
);

router.get(
  "/getCoScholasticGrades",
  authMiddleware,
  checkPermission("manage_exam_marks"),
  getCoScholasticGrades,
);

router.put(
  "/updateCoScholasticGrade",
  authMiddleware,
  checkPermission("manage_exam_marks"),
  updateCoScholasticGrade,
);

router.delete(
  "/deleteCoScholasticGrade",
  authMiddleware,
  checkPermission("manage_exam_marks"),
  deleteCoScholasticGrade,
);

router.get(
  "/generateMarksheet",
  authMiddleware,
  checkPermission("generate_marksheet"),
  generateMarksheet,
);

router.get(
  '/generateAdmitCard',
  authMiddleware,
  checkPermission('generate_marksheet'),
  generateAdmitCard
);


//////////////////////////////////////Transport fee/////////////////////////////////////
router.post(
  '/createRoute',
  authMiddleware,
  checkPermission('manage_transport'),
  createRoute
);

router.put(
  '/updateRoute',
  authMiddleware,
  checkPermission('manage_transport'),
  updateRoute
);

router.delete(
  '/deleteRoute',
  authMiddleware,
  checkPermission('manage_transport'),
  deleteRoute
);

router.get(
  '/getRoutes',
  authMiddleware,
  checkPermission('manage_transport'),
  getRoutes
);

router.post(
  '/createStop',
  authMiddleware,
  checkPermission('manage_transport'),
  createStop
);

router.put(
  '/updateStop',
  authMiddleware,
  checkPermission('manage_transport'),
  updateStop
);

router.delete(
  '/deleteStop',
  authMiddleware,
  checkPermission('manage_transport'),
  deleteStop
);

router.get(
  '/getStops',
  authMiddleware,
  checkPermission('manage_transport'),
  getStops
);

router.post(
  '/assignStudentTransport',
  authMiddleware,
  checkPermission('manage_transport'),
  assignStudentTransport
);

router.put(
  '/discontinueStudentTransport',
  authMiddleware,
  checkPermission('manage_transport'),
  discontinueStudentTransport
);

router.get(
  '/getStudentTransport',
  authMiddleware,
  checkPermission('manage_transport'),
  getStudentTransport
);

router.get(
  '/getRouteStudents',
  authMiddleware,
  checkPermission('manage_transport'),
  getRouteStudents
);

router.get(
  '/getDashboardStats',
  authMiddleware,
  checkPermission('manage_school_settings'),
  getDashboardStats
);

router.get(
  '/getAllTransportStudents',
  authMiddleware,
  checkPermission('manage_transport'),
  getAllTransportStudents
);

router.get(
  "/getAcademicYears",
  authMiddleware,
  checkPermission("view_timetable"),    // added temporary key
  getAcademicYears,
);

export default router;
