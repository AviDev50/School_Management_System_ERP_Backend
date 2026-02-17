import * as studentService from "./student.service.js";

export async function getStudentDetailsByIdStudentSide(req, res) {
  try {
    const { student_id, school_id, class_id, section_id } = req.user;

    const result = await studentService.getStudentByIdService(
      student_id,
      school_id,
      class_id,
      section_id,
      req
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
