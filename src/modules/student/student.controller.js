import * as studentService from "./student.service.js";
import * as schoolAdminService from "../schooladmin/schooladmin.service.js";
import crypto from "crypto";

//used service of schooladmin here
export async function getStudentDetailsByIdStudentSide(req, res) {
  try {
    const { student_id, school_id } = req.user;

    const result = await schoolAdminService.getStudentByIdService(
      student_id,
      school_id,
      req,
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student details fetched successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getStudentAttendanceForStudentSide(req, res) {
  try {
    const { school_id, role, student_id } = req.user;

    // Extra safety
    if (role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only students can access this.",
      });
    }

    const result =
      await studentService.getStudentAttendanceForStudentSideService(
        school_id,
        student_id,
      );

    res.json({
      success: true,
      message: "Attendance fetched successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

///////////////homework/////////////////////////////////////////////////////////////////

export async function submitHomework(req, res) {
  try {
    const result = await studentService.submitHomework(req);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    console.error("submitHomework error:", err.message);

    if (
      err.message === "Homework ID required" ||
      err.message === "Homework not assigned to this student" ||
      err.message === "Only PDF files are allowed"
    ) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (err.message === "Homework already submitted") {
      return res.status(409).json({ success: false, message: err.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function getStudentHomeworkSubjectWise(req, res) {
  try {
    const { student_id, school_id } = req.user;
    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const data = await studentService.getStudentHomeworkSubjectWiseService({
      student_id,
      school_id,
      baseUrl,
    });

    return res.json({ success: true, data });
  } catch (err) {
    console.error("getStudentHomeworkSubjectWise error:", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

///////////////////////////student side fee payment/////////////////////////////
export async function getStudentFeesStudentSide(req, res) {
  try {
    const school_id = req.user.school_id;
    let student_id;
    const { academic_year } = req.query;

    // Auto-detect based on role
    if (req.user.role === "student") {
      // Student apni hi fees dekh sakta
      student_id = req.user.student_id;

      if (!student_id) {
        return res.status(403).json({
          success: false,
          message: "Student ID not found in session",
        });
      }
    } else {
      // Accountant/Admin query param se le sakta
      student_id = req.query.student_id;

      if (!student_id) {
        return res.status(400).json({
          success: false,
          message: "student_id is required",
        });
      }
    }

    const result = await schoolAdminService.getStudentFeesService(
      student_id,
      academic_year,
      school_id,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get Student Fees Error:", error.message);

    if (error.message === "Student not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch fees",
    });
  }
}


