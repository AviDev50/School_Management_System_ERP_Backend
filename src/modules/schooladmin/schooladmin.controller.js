import * as schoolAdminService from "./schooladmin.service.js";
import { validationResult, body, param, query } from "express-validator";
import { getCurrentAcademicYear } from "../../utils/academicYear.utils.js"

export async function registerTeacher(req, res) {
  try {
    const school_id = req.user.school_id;

    // here we get path from files
    const photos = {};
    if (req.files) {
      photos.teacher_photo = req.files.teacher_photo?.[0]?.path || null;
      photos.aadhar_card = req.files.aadhar_card?.[0]?.path || null;
    }

    const result = await schoolAdminService.registerTeacherService({
      ...req.body,
      ...photos,
      school_id,
    });

    return res.status(201).json({
      success: true,
      message: "Teacher registered successfully",
      data: result,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function registerStudent(req, res) {
  try {
    const school_id = req.user.school_id;

    //here we add Uploaded files paths
    const photos = {};
    if (req.files) {
      photos.student_photo = req.files.student_photo?.[0]?.path || null;
      photos.aadhar_card = req.files.aadhar_card?.[0]?.path || null;
      photos.father_photo = req.files.father_photo?.[0]?.path || null;
      photos.mother_photo = req.files.mother_photo?.[0]?.path || null;
    }

    const result = await schoolAdminService.registerStudentService({
      ...req.body,
      ...photos,
      school_id,
    });

    return res.status(201).json({
      success: true,
      message: "Student registered successfully",
      data: result,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function registerAccountant(req, res) {
  try {
    const school_id = req.user.school_id;

    const photos = {};
    if (req.files) {
      photos.accountant_photo = req.files.accountant_photo?.[0]?.path || null;
      photos.aadhar_card = req.files.aadhar_card?.[0]?.path || null;
    }

    const result = await schoolAdminService.registerAccountantService({
      ...req.body,
      ...photos,
      school_id,
    });

    return res.status(201).json({
      success: true,
      message: "Accountant registered successfully",
      data: result,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function getTotalStudentsListBySchoolId(req, res) {
  try {
    const school_id = req.user.school_id;
    const { page, limit, class_id, section_id, search } = req.query;

    const result = await schoolAdminService.getTotalStudentsListService(
      {
        school_id,
        page,
        limit,
        class_id,
        section_id,
        search,
      },
      req,
    );

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getTotalTeachersListBySchoolId(req, res) {
  try {
    const school_id = req.user.school_id;
    const { page, limit } = req.query;

    const result = await schoolAdminService.getTotalTeachersListService(
      {
        school_id,
        page,
        limit,
      },
      req,
    );

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getTotalAccountantsListBySchoolId(req, res) {
  try {
    const school_id = req.user.school_id;
    const { page, limit } = req.query;

    const result = await schoolAdminService.getTotalAccountantsListService(
      {
        school_id,
        page,
        limit,
      },
      req,
    );

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function addNewClass(req, res) {
  try {
    const result = await schoolAdminService.addNewClassService(req.body);
    return res.status(201).json({
      success: true,
      message: "Class added successfully",
      data: [result],
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function createClass(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.createClassService(
      school_id,
      req.body,
    );

    res.json({
      success: true,
      message: "Class created successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateClass(req, res) {
  try {
    const { class_id } = req.body;
    const school_id = req.user.school_id;
    console.log(req.body);

    await schoolAdminService.updateClassService(class_id, school_id, req.body);

    res.json({
      success: true,
      message: "Class updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getAllClasses(req, res) {
  try {
    const school_id = req.user.school_id;

    const classes = await schoolAdminService.getAllClassesService(school_id);

    res.json({
      success: true,
      data: classes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function deleteClass(req, res) {
  try {
    const { class_id } = req.body;
    const school_id = req.user.school_id;
    console.log(req.body);

    await schoolAdminService.deleteClassService(class_id, school_id);

    res.json({
      success: true,
      message: "Class deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function createSection(req, res) {
  try {
    const school_id = req.user.school_id;

    const result = await schoolAdminService.createSectionService(
      school_id,
      req.body,
    );

    res.json({
      success: true,
      message: "Section created successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateSection(req, res) {
  try {
    const school_id = req.user.school_id;
    const { section_id } = req.params; // for single update
    const data = req.body;

    const result = await schoolAdminService.updateSectionService(
      school_id,
      section_id,
      data,
    );

    res.json({
      success: true,
      message: "Section updated successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getAllSections(req, res) {
  try {
    const school_id = req.user.school_id;
    const { class_id } = req.query;

    const sections = await schoolAdminService.getAllSectionsService(
      school_id,
      class_id,
    );

    res.json({
      success: true,
      data: sections,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function deleteSection(req, res) {
  try {
    const { section_id } = req.body;
    const school_id = req.user.school_id;

    await schoolAdminService.deleteSectionService(section_id, school_id);

    res.json({
      success: true,
      message: "Section deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function createSubject(req, res) {
  try {
    const school_id = req.user.school_id;
    const { subject_name, assessment_model } = req.body;

    if (!subject_name || !assessment_model) {
      return res.status(400).json({
        success: false,
        message: "subject_name  and assessment model is required",
      });
    }

    if (!["scholastic", "co_scholastic"].includes(assessment_model)) {
      return res.status(400).json({
        success: false,
        message: "assessment_model must be scholastic or co_scholastic",
      });
    }

    const result = await schoolAdminService.createSubjectService(
      school_id,
      subject_name,
      assessment_model,
    );

    return res.status(201).json({
      success: true,
      message: "Subject created successfully",
      data: result,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateSubject(req, res) {
  try {
    const school_id = req.user.school_id;
    const { subject_id, subject_name, assessment_model } = req.body;

    if (!subject_id) {
      return res.status(400).json({
        success: false,
        message: "subject_id is required",
      });
    }

    if (
      assessment_model &&
      !["scholastic", "co_scholastic"].includes(assessment_model)
    ) {
      return res.status(400).json({
        success: false,
        message: "assessment_model must be scholastic or co_scholastic",
      });
    }

    await schoolAdminService.updateSubjectService(
      subject_id,
      subject_name,
      assessment_model,
      school_id,
    );

    res.json({
      success: true,
      message: "Subject updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getAllSubjects(req, res) {
  try {
    const school_id = req.user.school_id;

    const subjects = await schoolAdminService.getAllSubjectsService(school_id);

    res.json({
      success: true,
      data: subjects,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function deleteSubject(req, res) {
  try {
    const school_id = req.user.school_id;
    const { subject_id } = req.body;

    if (!subject_id) {
      return res.status(400).json({
        success: false,
        message: "subject_id is required",
      });
    }

    await schoolAdminService.deleteSubjectService(subject_id, school_id);

    res.json({
      success: true,
      message: "Subject deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function createTimetable(req, res) {
  try {
    const school_id = req.user.school_id;
    const {
      class_id,
      section_id,
      subject_id,
      teacher_id,
      day_of_week,
      start_time,
      end_time,
    } = req.body;

    if (
      !class_id ||
      !section_id ||
      !subject_id ||
      !teacher_id ||
      !day_of_week ||
      !start_time ||
      !end_time
    ) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided",
      });
    }

    await schoolAdminService.createTimetableService({
      school_id,
      class_id,
      section_id,
      subject_id,
      teacher_id,
      day_of_week,
      start_time,
      end_time,
    });

    res.status(201).json({
      success: true,
      message: "Timetable created successfully",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
}

export async function updateTimetable(req, res) {
  try {
    const school_id = req.user.school_id;
    const {
      timetable_id,
      subject_id,
      teacher_id,
      day_of_week,
      start_time,
      end_time,
    } = req.body;

    if (!timetable_id) {
      return res.status(400).json({
        success: false,
        message: "timetable_id required",
      });
    }

    await schoolAdminService.updateTimetableService(timetable_id, school_id, {
      subject_id,
      teacher_id,
      day_of_week,
      start_time,
      end_time,
    });

    res.json({
      success: true,
      message: "Timetable updated successfully",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
}

export async function deleteTimetable(req, res) {
  try {
    await schoolAdminService.deleteTimetableService(req.body.timetable_id);
    res.json({ message: "Timetable deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getTimetable(req, res) {
  try {
    const school_id = req.user.school_id;
    const { class_id, section_id } = req.query;
    console.log("PARAMS:", req.params);
    console.log("SCHOOL ID:", school_id);

    if (!class_id || !section_id) {
      return res.status(400).json({
        success: false,
        message: "class_id, section_id required",
      });
    }

    const data = await schoolAdminService.getTimetable(
      school_id,
      class_id,
      section_id,
    );

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getStudentById(req, res) {
  try {
    const { student_id } = req.query;
    const school_id = req.user.school_id;
    if (!student_id) {
      return res.status(400).json({
        success: false,
        message: "student_id must be a valid positive number",
      });
    }

    const data = await schoolAdminService.getStudentByIdService(
      student_id,
      school_id,
      req,
    );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function getTeacherById(req, res) {
  try {
    const { teacher_id } = req.query;
    const school_id = req.user.school_id;

    const data = await schoolAdminService.getTeacherByIdService(
      teacher_id,
      school_id,
      req,
    );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Teacher not found",
      });
    }

    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function getAccountantById(req, res) {
  try {
    const { accountant_id } = req.query;
    const school_id = req.user.school_id;

    const data = await schoolAdminService.getAccountantByIdService(
      accountant_id,
      school_id,
      req,
    );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Accountant not found",
      });
    }

    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function updateStudent(req, res) {
  try {
    const school_id = req.user.school_id;
    const { student_id } = req.body;

    if (!student_id) {
      return res.status(400).json({
        success: false,
        message: "student_id is required",
      });
    }

    const photos = {};
    if (req.files) {
      if (req.files.student_photo)
        photos.student_photo = req.files.student_photo[0].path;

      if (req.files.aadhar_card)
        photos.aadhar_card = req.files.aadhar_card[0].path;

      if (req.files.father_photo)
        photos.father_photo = req.files.father_photo[0].path;

      if (req.files.mother_photo)
        photos.mother_photo = req.files.mother_photo[0].path;
    }

    const result = await schoolAdminService.updateStudentService({
      ...req.body,
      ...photos,
      school_id,
    });

    return res.json({
      success: true,
      message: "Student updated successfully",
      data: result,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function updateTeacher(req, res) {
  try {
    const school_id = req.user.school_id;
    const { teacher_id } = req.body;

    if (!teacher_id) {
      return res.status(400).json({
        success: false,
        message: "teacher_id is required",
      });
    }

    const photos = {};
    if (req.files) {
      if (req.files.teacher_photo)
        photos.teacher_photo = req.files.teacher_photo[0].path;

      if (req.files.aadhar_card)
        photos.aadhar_card = req.files.aadhar_card[0].path;
    }

    const result = await schoolAdminService.updateTeacherService(
      teacher_id,
      { ...req.body, ...photos },
      school_id,
    );

    return res.json({
      success: true,
      message: "Teacher updated successfully",
      data: result,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function updateAccountant(req, res) {
  try {
    const school_id = req.user.school_id;
    const { accountant_id } = req.body;

    if (!accountant_id) {
      return res.status(400).json({
        success: false,
        message: "accountant_id is required",
      });
    }

    const photos = {};
    if (req.files) {
      if (req.files.accountant_photo)
        photos.accountant_photo = req.files.accountant_photo[0].path;

      if (req.files.aadhar_card)
        photos.aadhar_card = req.files.aadhar_card[0].path;
    }

    const result = await schoolAdminService.updateAccountantService(
      accountant_id,
      { ...req.body, ...photos },
      school_id,
    );

    return res.json({
      success: true,
      message: "Accountant updated successfully",
      data: result,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function deleteStudentById(req, res) {
  try {
    const school_id = req.user.school_id;
    const { student_id } = req.body;

    if (!student_id) {
      return res.status(400).json({
        success: false,
        message: "student_id is required",
      });
    }

    await schoolAdminService.deleteStudentService(student_id, school_id);

    return res.json({
      success: true,
      message: "Student deleted successfully",
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function deleteTeacherById(req, res) {
  try {
    const school_id = req.user.school_id;
    const { teacher_id } = req.body;

    if (!teacher_id) {
      return res.status(400).json({
        success: false,
        message: "teacher_id is required",
      });
    }

    await schoolAdminService.deleteTeacherService(teacher_id, school_id);

    return res.json({
      success: true,
      message: "Teacher deleted successfully",
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function deleteAccountantById(req, res) {
  try {
    const school_id = req.user.school_id;
    const { accountant_id } = req.body;

    if (!accountant_id) {
      return res.status(400).json({
        success: false,
        message: "accountant_id is required",
      });
    }

    await schoolAdminService.deleteAccountantService(accountant_id, school_id);

    return res.json({
      success: true,
      message: "Accountant deleted successfully",
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function createNotice(req, res) {
  try {
    const school_id = req.user.school_id;

    const result = await schoolAdminService.createNoticeService(
      school_id,
      req.body,
    );

    res.status(201).json({
      success: true,
      message: "Notice created successfully",
      data: result,
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function getNotices(req, res) {
  try {
    const school_id = req.user.school_id;

    const data = await schoolAdminService.getNoticesService(school_id);

    res.json({
      success: true,
      data,
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function getNoticeById(req, res) {
  try {
    const school_id = req.user.school_id;
    const { notice_id } = req.params;

    const data = await schoolAdminService.getNoticeByIdService(
      notice_id,
      school_id,
    );

    res.json({
      success: true,
      data,
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function updateNotice(req, res) {
  try {
    const school_id = req.user.school_id;
    const { notice_id } = req.body;

    await schoolAdminService.updateNoticeService(
      notice_id,
      school_id,
      req.body,
    );

    res.json({
      success: true,
      message: "Notice updated successfully",
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function deleteNotice(req, res) {
  try {
    const school_id = req.user.school_id;
    const { notice_id } = req.body;

    await schoolAdminService.deleteNoticeService(notice_id, school_id);

    res.json({
      success: true,
      message: "Notice deleted successfully",
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

// export async function createStudentAttendance(req, res) {
//   try {
//     const school_id = req.user.school_id;
//     const result = await schoolAdminService.createStudentAttendanceService(
//       school_id,
//       req.body,
//       req.user.user_id
//     );
//     console.log(req)

//     res.json({
//       success: true,
//       message: "Attendance marked successfully",
//       data: result
//     });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// }

export async function createAllStudentAttendance(req, res) {
  try {
    const school_id = req.user.school_id;
    const user_id = req.user.user_id;

    const result = await schoolAdminService.createBulkAttendanceService(
      school_id,
      req.body,
      user_id,
    );

    res.json({
      success: true,
      message: result.message,
      data: {
        total: result.total,
        successful: result.successful,
        failed: result.failed,
        errors: result.errors,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateAllStudentAttendance(req, res) {
  try {
    const school_id = req.user.school_id;
    const user_id = req.user.user_id;

    const result = await schoolAdminService.updateBulkAttendanceService(
      school_id,
      req.body,
      user_id,
    );

    return res.json({
      success: true,
      message: result.message,
      data: {
        total: result.total,
        updated: result.updated,
        skipped: result.skipped,
        errors: result.errors,
      },
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getAttendanceMarkingSheet(req, res) {
  try {
    const school_id = req.user.school_id;
    const { class_id, section_id } = req.query;

    const result = await schoolAdminService.getStudentsListService(
      school_id,
      class_id,
      section_id,
    );

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

// export async function getStudentAttendance(req, res) {
//   try {
//     const school_id = req.user.school_id;
//     const result = await schoolAdminService.getStudentAttendanceService(
//       school_id,
//       req.query
//     );

//     res.json({ success: true, data: result });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// }

export async function updateStudentAttendanceByAttendanceId(req, res) {
  try {
    const school_id = req.user.school_id;
    const { attendance_id } = req.body;

    const result = await schoolAdminService.updateStudentAttendanceService(
      attendance_id,
      school_id,
      req.body,
    );

    res.json({
      success: true,
      message: "Attendance updated successfully",
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function deleteStudentAttendance(req, res) {
  try {
    const school_id = req.user.school_id;
    const { attendance_id } = req.body;

    await schoolAdminService.deleteStudentAttendanceService(
      attendance_id,
      school_id,
    );

    res.json({
      success: true,
      message: "Attendance deleted successfully",
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function createTeacherAttendance(req, res) {
  try {
    const school_id = req.user.school_id;
    const user_id = req.user.user_id;

    const result = await schoolAdminService.createTeacherAttendanceService(
      school_id,
      req.body,
      user_id,
    );

    res.json({
      success: true,
      message: "Teacher attendance marked successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function getTeacherAttendance(req, res) {
  try {
    const school_id = req.user.school_id;

    const data = await schoolAdminService.getTeacherAttendanceService(
      school_id,
      req.query,
    );

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateTeacherAttendance(req, res) {
  try {
    const school_id = req.user.school_id;
    const { attendance_id } = req.body;

    await schoolAdminService.updateTeacherAttendanceService(
      attendance_id,
      school_id,
      req.body,
    );

    res.json({
      success: true,
      message: "Teacher attendance updated successfully",
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function deleteTeacherAttendance(req, res) {
  try {
    const school_id = req.user.school_id;
    const { attendance_id } = req.body;

    await schoolAdminService.deleteTeacherAttendanceService(
      attendance_id,
      school_id,
    );

    res.json({
      success: true,
      message: "Teacher attendance deleted successfully",
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function createAccountantAttendance(req, res) {
  try {
    const school_id = req.user.school_id;
    const marked_by = req.user.user_id;

    const result = await schoolAdminService.createAccountantAttendanceService(
      school_id,
      req.body,
      marked_by,
    );

    res.json({
      success: true,
      message: "Accountant attendance marked successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function getAccountantAttendance(req, res) {
  try {
    const school_id = req.user.school_id;

    const result = await schoolAdminService.getAccountantAttendanceService(
      school_id,
      req.query,
    );

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function updateAccountantAttendance(req, res) {
  try {
    const school_id = req.user.school_id;
    const { attendance_id } = req.body;
    c;
    await schoolAdminService.updateAccountantAttendanceService(
      attendance_id,
      school_id,
      req.body,
    );

    res.json({
      success: true,
      message: "Accountant attendance updated successfully",
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function deleteAccountantAttendance(req, res) {
  try {
    const school_id = req.user.school_id;
    const { attendance_id } = req.body;

    await schoolAdminService.deleteAccountantAttendanceService(
      attendance_id,
      school_id,
    );

    res.json({
      success: true,
      message: "Accountant attendance deleted successfully",
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function getAllClassList(req, res) {
  try {
    const school_id = req.user.school_id;

    const classes = await schoolAdminService.getAllClassListService(school_id);

    res.status(200).json({
      success: true,
      data: classes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getAllStudentAttendanceByClassSection(req, res) {
  try {
    const school_id = req.user.school_id;
    const { class_id, section_id, date } = req.query;

    if (!class_id || !section_id) {
      return res.status(400).json({
        success: false,
        message: "Class ID and Section ID are required",
      });
    }

    const result = await schoolAdminService.getStudentsForAttendanceService(
      school_id,
      class_id,
      section_id,
      date,
    );

    res.json({
      success: true,
      message: "Students fetched successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function createFeeHead(req, res) {
  try {
    const school_id = req.user.school_id;
    const data = { ...req.body, school_id };

    const result = await schoolAdminService.createFeeHeadService(data);

    return res.status(201).json({
      success: true,
      message: result.message,
      data: {
        fee_head_id: result.fee_head_id,
      },
    });
  } catch (error) {
    console.error("Create Fee Head Error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getAllFeeHeads(req, res) {
  try {
    const school_id = req.user.school_id;
    //const includeInactive = req.query.include_inactive === 'true';

    const result = await schoolAdminService.getFeeHeadsService(school_id);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get Fee Heads Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch fee heads",
    });
  }
}

export async function getFeeHeadById(req, res) {
  try {
    const school_id = req.user.school_id;
    const { fee_head_id } = req.query;

    if (isNaN(fee_head_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fee head ID",
      });
    }

    const feeHead = await schoolAdminService.getFeeHeadByIdService(
      fee_head_id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      data: feeHead,
    });
  } catch (error) {
    console.error("Get Fee Head Error:", error.message);

    if (error.message === "Fee head not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch fee head",
    });
  }
}

export async function updateFeeHead(req, res) {
  try {
    const school_id = req.user.school_id;
    const { fee_head_id } = req.body;

    if (isNaN(fee_head_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fee head ID",
      });
    }

    const result = await schoolAdminService.updateFeeHeadService(
      fee_head_id,
      school_id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Update Fee Head Error:", error.message);

    if (error.message === "Fee head not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function deleteFeeHead(req, res) {
  try {
    const school_id = req.user.school_id;
    const { fee_head_id } = req.body;

    if (isNaN(fee_head_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fee head ID",
      });
    }

    const result = await schoolAdminService.deleteFeeHeadService(
      fee_head_id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Delete Fee Head Error:", error.message);

    if (error.message === "Fee head not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function createFineRule(req, res) {
  try {
    const school_id = req.user.school_id;
    const data = { ...req.body, school_id };

    const result = await schoolAdminService.createFineRuleService(data);

    return res.status(201).json({
      success: true,
      message: result.message,
      data: {
        fine_rule_id: result.fine_rule_id,
      },
    });
  } catch (error) {
    console.error("Create Fine Rule Error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getAllFineRules(req, res) {
  try {
    const school_id = req.user.school_id;
    const includeInactive = req.query.include_inactive === "true";

    const result = await schoolAdminService.getFineRulesService(
      school_id,
      includeInactive,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get Fine Rules Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch fine rules",
    });
  }
}

export async function getFineRuleById(req, res) {
  try {
    const school_id = req.user.school_id;
    const { fine_rule_id } = req.query;

    if (isNaN(fine_rule_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fine rule ID",
      });
    }

    const fineRule = await schoolAdminService.getFineRuleByIdService(
      fine_rule_id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      data: fineRule,
    });
  } catch (error) {
    console.error("Get Fine Rule Error:", error.message);

    if (error.message === "Fine rule not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch fine rule",
    });
  }
}

export async function updateFineRule(req, res) {
  try {
    const school_id = req.user.school_id;
    const { fine_rule_id } = req.body;

    if (isNaN(fine_rule_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fine rule ID",
      });
    }

    const result = await schoolAdminService.updateFineRuleService(
      fine_rule_id,
      school_id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Update Fine Rule Error:", error.message);

    if (error.message === "Fine rule not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function deleteFineRule(req, res) {
  try {
    const school_id = req.user.school_id;
    const { fine_rule_id } = req.body;

    if (isNaN(fine_rule_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fine rule ID",
      });
    }

    const result = await schoolAdminService.deleteFineRuleService(
      fine_rule_id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Delete Fine Rule Error:", error.message);

    if (error.message === "Fine rule not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

//****************here fee controller starts******************************
export async function createFee(req, res) {
  try {
    const school_id = req.user.school_id;
    const data = { ...req.body, school_id };

    const result = await schoolAdminService.createFeeService(data);

    return res.status(201).json({
      success: true,
      message: result.message,
      data: {
        fee_id: result.fee_id,
        installments_created: result.installments_created,
      },
    });
  } catch (error) {
    console.error("Create Fee Error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getAllFees(req, res) {
  try {
    const school_id = req.user.school_id;
    const filters = {
      class_id: req.query.class_id ? parseInt(req.query.class_id) : undefined,
      academic_year: req.query.academic_year,
      fee_head_id: req.query.fee_head_id
        ? parseInt(req.query.fee_head_id)
        : undefined,
      status:
        req.query.status !== undefined ? parseInt(req.query.status) : undefined,
    };

    const result = await schoolAdminService.getFeesService(school_id, filters);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get Fees Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch fees",
    });
  }
}

export async function getFeeById(req, res) {
  try {
    const school_id = req.user.school_id;
    const fee_id = parseInt(req.query.id);

    if (isNaN(fee_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fee ID",
      });
    }

    const fee = await schoolAdminService.getFeeByIdService(fee_id, school_id);

    return res.status(200).json({
      success: true,
      data: fee,
    });
  } catch (error) {
    console.error("Get Fee Error:", error.message);

    if (error.message === "Fee not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch fee",
    });
  }
}

export async function getAvailableFeesForClass(req, res) {
  try {
    const school_id = req.user.school_id;
    const { class_id, academic_year } = req.query;

    if (!class_id || !academic_year) {
      return res.status(400).json({
        success: false,
        message: "class_id and academic_year are required",
      });
    }

    const result = await schoolAdminService.getAvailableFeesForClassService(
      school_id,
      parseInt(class_id),
      academic_year,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get Available Fees Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch available fees",
    });
  }
}

export async function deleteFee(req, res) {
  try {
    const school_id = req.user.school_id;
    const { fee_id } = req.body;

    if (isNaN(fee_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fee ID",
      });
    }

    const result = await schoolAdminService.deleteFeeService(fee_id, school_id);

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Delete Fee Error:", error.message);

    if (error.message === "Fee not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

//******************student view fee controller here for accountant*******************

export async function getStudentFees(req, res) {
  try {
    const school_id = req.user.school_id;
    const { academic_year, student_id } = req.query;
    console.log(req.query);

    if (!student_id) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Student ID not found.",
      });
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

export async function getAllStudents(school_id) {
  const query = `
    SELECT 
      s.student_id,
      u.name,
      s.admission_no,
      c.class_name,
      sec.section_name,
      CONCAT(c.class_name, '-', sec.section_name) as class_section
    FROM students s
    JOIN users u ON s.user_id = u.user_id
    JOIN classes c ON s.class_id = c.class_id
    JOIN sections sec ON s.section_id = sec.section_id
    WHERE s.school_id = ? 
      AND s.status = 1 
      AND s.deleted_at IS NULL
    ORDER BY c.class_order ASC, c.class_name ASC, sec.section_name ASC, u.name ASC
  `;

  const [rows] = await db.query(query, [school_id]);
  return rows;
}

export async function recordOfflinePayment(req, res) {
  try {
    const school_id = req.user.school_id;
    const data = { ...req.body };
    console.log(req.body);

    if (
      !data.student_id ||
      !data.student_fee_installment_id ||
      !data.amount ||
      !data.payment_mode
    ) {
      return res.status(400).json({
        success: false,
        message:
          "student_id, student_fee_installment_id, amount, and payment_mode are required",
      });
    }

    const validModes = [
      "online",
      "offline",
      "cash",
      "cheque",
      "bank_transfer",
      "dd",
    ];
    if (!validModes.includes(data.payment_mode)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid payment mode. Must be: cash, cheque, dd, or bank_transfer",
      });
    }

    const result = await schoolAdminService.recordOfflinePaymentService(
      school_id,
      data,
    );

    return res.status(201).json({
      success: true,
      message: result.message,
      data: {
        payment_id: result.payment_id,
        receipt_number: result.receipt_number,
        amount: result.amount,
        status: result.status,
      },
    });
  } catch (error) {
    console.error("Record Offline Payment Error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getStudentMonthlyFees(req, res) {
  try {
    const { school_id } = req.user;
    const { student_id } = req.query;
    const { class_id, section_id, academic_year } = req.query;

    const data = await schoolAdminService.getStudentMonthlyFees({
      school_id,
      student_id,
      class_id,
      section_id,
      academic_year,
    });

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function discontinueFee(req, res) {
  try {
    const { student_id, student_fee_id, discontinued_on, discontinue_reason } =
      req.body;

    if (
      !student_id ||
      !student_fee_id ||
      !discontinued_on ||
      !discontinue_reason
    ) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing",
      });
    }

    const data = {
      student_id,
      student_fee_id,
      school_id: req.user.school_id,
      performed_by: req.user.user_id,
      discontinued_on,
      discontinue_reason,
    };

    const result = await schoolAdminService.discontinueFeeService(data);

    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error("Discontinue fee controller error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// export async function getPaymentById(req, res) {
//   try {
//     const { payment_id } = req.params;
//     const school_id = req.user.school_id; // From JWT

//     if (!payment_id) {
//       return res.status(400).json({
//         success: false,
//         message: 'Payment ID is required'
//       });
//     }

//     const result = await paymentService.getPaymentByIdService(
//       payment_id,
//       school_id
//     );

//     if (!result) {
//       return res.status(404).json({
//         success: false,
//         message: 'Payment not found'
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       data: result
//     });

//   } catch (error) {
//     console.error('Get Payment By ID Error:', error.message);

//     return res.status(500).json({
//       success: false,
//       message: 'Failed to fetch payment details'
//     });
//   }
// }

export async function createExamType(req, res) {
  try {
    const { school_id } = req.user;
    const {
      type_name,
      description,
      weightage_percentage,
      display_order,
      status,
    } = req.body;

    const data = await schoolAdminService.createExamTypeService({
      school_id,
      type_name,
      description,
      weightage_percentage,
      display_order,
      status,
    });

    res.status(201).json({
      success: true,
      message: "Exam type created successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getExamTypes(req, res) {
  try {
    const { school_id } = req.user;

    const data = await schoolAdminService.getExamTypesService({
      school_id,
    });

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateExamType(req, res) {
  try {
    const { school_id } = req.user;
    const { exam_type_id } = req.params;

    const data = await schoolAdminService.updateExamTypeService({
      school_id,
      exam_type_id,
      ...req.body,
    });

    res.json({
      success: true,
      message: "Exam type updated successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function deleteExamType(req, res) {
  try {
    const { school_id } = req.user;
    const { exam_type_id } = req.body;

    await schoolAdminService.deleteExamTypeService({
      school_id,
      exam_type_id,
    });

    res.json({
      success: true,
      message: "Exam type deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function createExam(req, res) {
  try {
    const { school_id } = req.user;

    const data = await schoolAdminService.createExamService({
      school_id,
      ...req.body,
    });

    res.status(201).json({
      success: true,
      message: "Exam created successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getExams(req, res) {
  try {
    const { school_id } = req.user;
    const { academic_year, status } = req.query;

    const data = await schoolAdminService.getExamsService({
      school_id,
      academic_year,
      status,
    });

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateExam(req, res) {
  try {
    const { school_id } = req.user;
    const { exam_id } = req.params;

    const data = await schoolAdminService.updateExamService({
      school_id,
      exam_id,
      ...req.body,
    });

    res.json({
      success: true,
      message: "Exam updated successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function deleteExam(req, res) {
  try {
    const { school_id } = req.user;
    const { exam_id } = req.body;

    await schoolAdminService.deleteExamService({
      school_id,
      exam_id,
    });

    res.json({
      success: true,
      message: "Exam deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function createExamTimetable(req, res) {
  try {
    const { school_id } = req.user;

    const data = await schoolAdminService.createExamTimetableService({
      school_id,
      ...req.body,
    });

    res.status(201).json({
      success: true,
      message: "Exam timetable created successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getExamTimetable(req, res) {
  try {
    const { school_id } = req.user;
    const { exam_id, class_id, section_id } = req.query;
    console.log(req.query);

    const data = await schoolAdminService.getExamTimetableService({
      school_id,
      exam_id,
      class_id,
      section_id,
    });

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateExamTimetable(req, res) {
  try {
    const { school_id } = req.user;
    const { timetable_id } = req.params;

    const data = await schoolAdminService.updateExamTimetableService({
      school_id,
      timetable_id,
      ...req.body,
    });

    res.json({
      success: true,
      message: "Exam timetable updated successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function deleteExamTimetable(req, res) {
  try {
    const { school_id } = req.user;
    const { timetable_id } = req.body;

    await schoolAdminService.deleteExamTimetableService({
      school_id,
      timetable_id,
    });

    res.json({
      success: true,
      message: "Exam timetable deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function createExamMarks(req, res) {
  try {
    const { school_id, user_id } = req.user;

    const data = await schoolAdminService.createExamMarksService({
      school_id,
      entered_by: user_id,
      ...req.body,
    });

    res.status(201).json({
      success: true,
      message: "Marks entered successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getExamMarks(req, res) {
  try {
    const { school_id } = req.user;
    const { exam_id, timetable_id, student_id, class_id, section_id } =
      req.query;

    const data = await schoolAdminService.getExamMarksService({
      school_id,
      exam_id,
      timetable_id,
      student_id,
      class_id,
      section_id,
    });

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateExamMarks(req, res) {
  try {
    const { school_id, user_id } = req.user;
    const { mark_id } = req.params;

    const data = await schoolAdminService.updateExamMarksService({
      school_id,
      mark_id,
      entered_by: user_id,
      ...req.body,
    });

    res.json({
      success: true,
      message: "Marks updated successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function deleteExamMarks(req, res) {
  try {
    const { school_id } = req.user;
    const { mark_id } = req.body;

    await schoolAdminService.deleteExamMarksService({
      school_id,
      mark_id,
    });

    res.json({
      success: true,
      message: "Marks deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getSchoolAdminProfile(req, res) {
  try {
    const schoolId = req.user.school_id;
    console.log(schoolId);

    const result =
      await schoolAdminService.getSchoolAdminProfileService(schoolId);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getStudentDetailsById(req, res) {
  try {
    const { student_id } = req.query;
    const school_id = req.user.school_id;

    if (!student_id) {
      return res.status(400).json({
        success: false,
        message: "student_id is required",
      });
    }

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
      message: "Student details get successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

///////////////////in-app notifications////////////////////////////

// ===================================================================
// VALIDATION RULES
// ===================================================================

const createNotificationValidation = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 200 })
    .withMessage("Title must not exceed 200 characters"),

  body("description").trim().notEmpty().withMessage("Description is required"),

  body("targets")
    .isArray({ min: 1 })
    .withMessage("At least one target is required"),

  body("targets.*.target_type")
    .isIn(["individual", "class_section", "class", "role_based", "school_wide"])
    .withMessage("Invalid target type"),

  body("targets.*.target_user_id")
    .optional()
    .isInt()
    .withMessage("Target user ID must be an integer"),

  body("targets.*.class_id")
    .optional()
    .isInt()
    .withMessage("Class ID must be an integer"),

  body("targets.*.section_id")
    .optional()
    .isInt()
    .withMessage("Section ID must be an integer"),

  body("targets.*.role")
    .optional()
    .isIn(["school_admin", "teacher", "student", "accountant", "parent"])
    .withMessage("Invalid role"),
];

const updateNotificationValidation = [
  param("id").isInt().withMessage("Notification ID must be an integer"),

  body("title")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Title cannot be empty")
    .isLength({ max: 200 })
    .withMessage("Title must not exceed 200 characters"),

  body("description")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Description cannot be empty"),

  body("status")
    .optional()
    .isInt({ min: 0, max: 1 })
    .withMessage("Status must be 0 or 1"),
];

const deleteNotificationValidation = [
  body("notification_ids")
    .optional()
    .isArray({ min: 1 })
    .withMessage("notification_ids must be a non-empty array"),

  body("notification_ids.*")
    .optional()
    .isInt()
    .withMessage("Each notification_id must be an integer"),

  body("is_all").isInt({ min: 0, max: 1 }).withMessage("is_all must be 0 or 1"),
];

const idParamValidation = [
  param("id").isInt().withMessage("Notification ID must be an integer"),
];

const paginationValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100"),

  query("is_read")
    .optional()
    .isIn(["0", "1", "true", "false"])
    .withMessage("is_read must be 0, 1, true, or false"),
];

export const createNotification = [
  ...createNotificationValidation,
  async (req, res) => {
    try {
      // Validation check
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const { title, description, targets } = req.body;
      const school_id = req.user.school_id;
      const sender_id = req.user.user_id;

      // Validate targets structure
      for (const target of targets) {
        const { target_type, target_user_id, class_id, section_id, role } =
          target;

        if (target_type === "individual" && !target_user_id) {
          return res.status(400).json({
            success: false,
            message: "target_user_id is required for individual target type",
          });
        }

        if (target_type === "class_section" && (!class_id || !section_id)) {
          return res.status(400).json({
            success: false,
            message:
              "class_id and section_id are required for class_section target type",
          });
        }

        if (target_type === "class" && !class_id) {
          return res.status(400).json({
            success: false,
            message: "class_id is required for class target type",
          });
        }

        if (target_type === "role_based" && !role) {
          return res.status(400).json({
            success: false,
            message: "role is required for role_based target type",
          });
        }
      }

      const result = await schoolAdminService.createNotification({
        school_id,
        sender_id,
        title,
        description,
        targets,
      });

      res.status(201).json({
        success: true,
        message: "Notification created successfully",
        data: result,
      });
    } catch (error) {
      console.error("Error in createNotification:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to create notification",
      });
    }
  },
];

/**
 * Get all notifications for logged-in user OR single notification by ID
 * GET /api/notifications/my-notifications
 * GET /api/notifications/my-notifications?id=123
 */
export const getMyNotifications = [
  ...paginationValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const recipient_id = req.user.user_id;
      const school_id = req.user.school_id;
      const notification_id = req.query.id ? parseInt(req.query.id) : null;

      // If ID provided, return single notification
      if (notification_id) {
        const notification = await schoolAdminService.getNotificationById({
          notification_id,
          recipient_id,
          school_id,
        });

        if (!notification) {
          return res.status(404).json({
            success: false,
            message: "Notification not found",
          });
        }

        return res.status(200).json({
          success: true,
          message: "Notification retrieved successfully",
          data: notification,
        });
      }

      // Otherwise return list with unread count
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const is_read =
        req.query.is_read !== undefined
          ? req.query.is_read === "1" || req.query.is_read === "true"
            ? 1
            : 0
          : undefined;

      const result = await schoolAdminService.getMyNotifications({
        recipient_id,
        school_id,
        page,
        limit,
        is_read,
      });

      res.status(200).json({
        success: true,
        message: "Notifications retrieved successfully",
        data: {
          unread_count: result.unread_count,
          notifications: result.notifications,
        },
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("Error in getMyNotifications:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to retrieve notifications",
      });
    }
  },
];

export const getUnreadCount = async (req, res) => {
  try {
    const recipient_id = req.user.user_id;
    const school_id = req.user.school_id;

    const count = await schoolAdminService.getUnreadCount({
      recipient_id,
      school_id,
    });

    res.status(200).json({
      success: true,
      message: "Unread count retrieved successfully",
      data: { unread_count: count },
    });
  } catch (error) {
    console.error("Error in getUnreadCount:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve unread count",
    });
  }
};

export const getNotificationById = [
  ...idParamValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const notification_id = parseInt(req.params.id);
      const recipient_id = req.user.user_id;
      const school_id = req.user.school_id;

      const notification = await schoolAdminService.getNotificationById({
        notification_id,
        recipient_id,
        school_id,
      });

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: "Notification not found",
        });
      }

      res.status(200).json({
        success: true,
        message: "Notification retrieved successfully",
        data: notification,
      });
    } catch (error) {
      console.error("Error in getNotificationById:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to retrieve notification",
      });
    }
  },
];

export const markAsRead = [
  ...idParamValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const notification_id = parseInt(req.params.id);
      const recipient_id = req.user.user_id;

      const result = await schoolAdminService.markAsRead({
        notification_id,
        recipient_id,
      });

      if (!result) {
        return res.status(404).json({
          success: false,
          message: "Notification not found or already read",
        });
      }

      res.status(200).json({
        success: true,
        message: "Notification marked as read",
      });
    } catch (error) {
      console.error("Error in markAsRead:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to mark notification as read",
      });
    }
  },
];

export const markAllAsRead = async (req, res) => {
  try {
    const recipient_id = req.user.user_id;
    const school_id = req.user.school_id;

    const result = await schoolAdminService.markAllAsRead({
      recipient_id,
      school_id,
    });

    res.status(200).json({
      success: true,
      message: `${result.affectedRows} notifications marked as read`,
    });
  } catch (error) {
    console.error("Error in markAllAsRead:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to mark all notifications as read",
    });
  }
};

export const updateNotification = [
  ...updateNotificationValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const notification_id = parseInt(req.params.id);
      const school_id = req.user.school_id;
      const sender_id = req.user.user_id;
      const { title, description, status } = req.body;

      const result = await schoolAdminService.updateNotification({
        notification_id,
        school_id,
        sender_id,
        title,
        description,
        status,
      });

      if (!result) {
        return res.status(404).json({
          success: false,
          message: "Notification not found or unauthorized",
        });
      }

      res.status(200).json({
        success: true,
        message: "Notification updated successfully",
      });
    } catch (error) {
      console.error("Error in updateNotification:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to update notification",
      });
    }
  },
];

/**
 * Soft delete notification(s)
 * DELETE /api/notifications
 * Body: { notification_ids: [1,2,3], is_all: 0 } or { is_all: 1 }
 */
export const deleteNotification = [
  ...deleteNotificationValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const { notification_ids, is_all } = req.body;
      const school_id = req.user.school_id;
      const sender_id = req.user.user_id;

      // Validate: Either is_all=1 OR notification_ids array required
      if (
        is_all !== 1 &&
        (!notification_ids || notification_ids.length === 0)
      ) {
        return res.status(400).json({
          success: false,
          message: "notification_ids array is required when is_all is not 1",
        });
      }

      const result = await schoolAdminService.deleteNotification({
        notification_ids: is_all === 1 ? null : notification_ids,
        is_all,
        school_id,
        sender_id,
      });

      if (result.deletedCount === 0) {
        return res.status(404).json({
          success: false,
          message: "No notifications found to delete or unauthorized",
        });
      }

      res.status(200).json({
        success: true,
        message: `${result.deletedCount} notification(s) deleted successfully`,
        data: { deleted_count: result.deletedCount },
      });
    } catch (error) {
      console.error("Error in deleteNotification:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to delete notification",
      });
    }
  },
];

export const getNotificationRecipients = [
  ...idParamValidation,
  ...paginationValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const notification_id = parseInt(req.params.id);
      const school_id = req.user.school_id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 50;
      const is_read =
        req.query.is_read !== undefined
          ? req.query.is_read === "1" || req.query.is_read === "true"
            ? 1
            : 0
          : undefined;

      const result = await schoolAdminService.getNotificationRecipients({
        notification_id,
        school_id,
        page,
        limit,
        is_read,
      });

      res.status(200).json({
        success: true,
        message: "Recipients retrieved successfully",
        data: result.recipients,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("Error in getNotificationRecipients:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to retrieve recipients",
      });
    }
  },
];

export const getSentNotifications = [
  ...paginationValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const sender_id = req.user.user_id;
      const school_id = req.user.school_id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;

      const result = await schoolAdminService.getSentNotifications({
        sender_id,
        school_id,
        page,
        limit,
      });

      res.status(200).json({
        success: true,
        message: "Sent notifications retrieved successfully",
        data: result.notifications,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("Error in getSentNotifications:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to retrieve sent notifications",
      });
    }
  },
];

////////////////////////push-notification/////////////////////////////

// controllers/schoolAdminController.js

// 1. Save Device Token API
export async function saveDeviceToken(req, res) {
  const { device_token, device_type } = req.body;
  const user_id = req.user.user_id; // Auth se milega

  // Validation
  if (!device_token) {
    return res
      .status(400)
      .json({ success: false, message: "device_token is required" });
  }
  if (!device_type) {
    return res
      .status(400)
      .json({ success: false, message: "device_type is required" });
  }
  if (!["android", "ios", "web"].includes(device_type)) {
    return res.status(400).json({
      success: false,
      message: "device_type must be android, ios, or web",
    });
  }

  try {
    await schoolAdminService.saveDeviceToken(
      user_id,
      device_token,
      device_type,
    );
    return res
      .status(200)
      .json({ success: true, message: "Device token saved successfully" });
  } catch (error) {
    console.error("Error saving device token:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to save device token" });
  }
}

// 2. Subscribe User to Topics API
export async function subscribeUserToTopics(req, res) {
  const user_id = req.user.user_id; // Auth se milega

  try {
    const topics = await schoolAdminService.subscribeUserToTopics(user_id);
    return res.status(200).json({
      success: true,
      message: "User subscribed to topics successfully",
      topics,
    });
  } catch (error) {
    console.error("Error subscribing user to topics:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to subscribe user to topics" });
  }
}

// // 3. Create Notification with Push API
// export async function createNotificationWithPush(req, res) {
//   const { title, description, targets } = req.body;
//   const school_id = req.user.school_id;  // Auth se milega
//   const sender_id = req.user.user_id;     // Auth se milega

//   // Validation
//   if (!title) {
//     return res.status(400).json({ success: false, message: 'title is required' });
//   }
//   if (!description) {
//     return res.status(400).json({ success: false, message: 'description is required' });
//   }
//   if (!targets || !Array.isArray(targets) || targets.length === 0) {
//     return res.status(400).json({ success: false, message: 'targets is required and must be a non-empty array' });
//   }

//   // Validate each target
//   for (const target of targets) {
//     if (!target.target_type) {
//       return res.status(400).json({ success: false, message: 'target_type is required in each target' });
//     }
//     if (!['individual', 'class_section', 'class', 'role_based', 'school_wide'].includes(target.target_type)) {
//       return res.status(400).json({ success: false, message: 'Invalid target_type' });
//     }
//     if (target.target_type === 'individual' && !target.target_user_id) {
//       return res.status(400).json({ success: false, message: 'target_user_id is required for individual target_type' });
//     }
//     if (target.target_type === 'class_section' && (!target.class_id || !target.section_id)) {
//       return res.status(400).json({ success: false, message: 'class_id and section_id are required for class_section target_type' });
//     }
//     if (target.target_type === 'class' && !target.class_id) {
//       return res.status(400).json({ success: false, message: 'class_id is required for class target_type' });
//     }
//     if (target.target_type === 'role_based' && !target.role) {
//       return res.status(400).json({ success: false, message: 'role is required for role_based target_type' });
//     }
//   }

//   try {
//     const notification_id = await schoolAdminService.createNotification(school_id, sender_id, title, description, targets);
//     return res.status(201).json({ success: true, message: 'Notification created and push sent successfully', notification_id });
//   } catch (error) {
//     console.error('Error creating notification with push:', error);
//     return res.status(500).json({ success: false, message: 'Failed to create notification with push' });
//   }
// }

//////////////////////role-permissions////////////////////////////////////////////

// Get all permissions grouped by section
export async function getAllPermissions(req, res) {
  try {
    const permissions = await schoolAdminService.getAllPermissions();

    return res.status(200).json({
      success: true,
      message: "Permissions fetched successfully",
      data: permissions,
    });
  } catch (error) {
    console.error("Get all permissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch permissions",
      error: error.message,
    });
  }
}

// Get permissions for a specific role
export async function getRolePermissions(req, res) {
  try {
    const { role } = req.params;
    const { school_id } = req.user; // ← token se
    console.log(req.user);

    const validRoles = ["school_admin", "teacher", "student", "accountant"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid role. Must be one of: school_admin, teacher, student, accountant",
      });
    }

    const permissions = await schoolAdminService.getRolePermissions(
      role,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: `Permissions for ${role} fetched successfully`,
      data: {
        role: role,
        permissions: permissions,
      },
    });
  } catch (error) {
    console.error("Get role permissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch role permissions",
      error: error.message,
    });
  }
}

// Assign multiple permissions to a role
export async function assignRolePermissions(req, res) {
  try {
    const { role, permission_ids } = req.body;
    const { school_id } = req.user; // ← token se

    if (!role || !permission_ids) {
      return res.status(400).json({
        success: false,
        message: "Role and permission_ids are required",
      });
    }

    const validRoles = ["school_admin", "teacher", "student", "accountant"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid role. Must be one of: school_admin, teacher, student, accountant",
      });
    }

    if (!Array.isArray(permission_ids) || permission_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: "permission_ids must be a non-empty array",
      });
    }

    if (!permission_ids.every((id) => Number.isInteger(id) && id > 0)) {
      return res.status(400).json({
        success: false,
        message: "All permission_ids must be valid positive integers",
      });
    }

    const result = await schoolAdminService.assignRolePermissions(
      role,
      permission_ids,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: "Permissions assigned successfully",
      data: result,
    });
  } catch (error) {
    console.error("Assign role permissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to assign permissions",
      error: error.message,
    });
  }
}

// Remove single or multiple permissions from a role
export async function removeRolePermission(req, res) {
  try {
    const { role, permission_ids } = req.body;
    const { school_id } = req.user;

    if (!role || !permission_ids) {
      return res.status(400).json({
        success: false,
        message: "Role and permission_ids are required",
      });
    }

    const validRoles = ["school_admin", "teacher", "student", "accountant"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid role. Must be one of: school_admin, teacher, student, accountant",
      });
    }

    let permissionIds = Array.isArray(permission_ids)
      ? permission_ids
      : [permission_ids];

    if (permissionIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "permission_ids cannot be empty",
      });
    }

    if (!permissionIds.every((id) => Number.isInteger(id) && id > 0)) {
      return res.status(400).json({
        success: false,
        message: "All permission_ids must be valid positive integers",
      });
    }

    const result = await schoolAdminService.removeRolePermissions(
      role,
      permissionIds,
      school_id,
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "No permissions found to remove for this role",
      });
    }

    return res.status(200).json({
      success: true,
      message: `${result.affectedRows} permission(s) removed successfully`,
      data: {
        role: role,
        removed_count: result.affectedRows,
        permission_ids: permissionIds,
      },
    });
  } catch (error) {
    console.error("Remove role permission error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove permissions",
      error: error.message,
    });
  }
}

// Get all users by role (dropdown ke liye)
export async function getUsersByRole(req, res) {
  try {
    const { role } = req.params;
    const { school_id } = req.user;
    console.log("school_id from token:", school_id);
    console.log("role:", role);

    const validRoles = ["teacher", "student", "accountant"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role. Must be one of: teacher, student, accountant",
      });
    }

    const users = await schoolAdminService.getUsersByRole(role, school_id);

    return res.status(200).json({
      success: true,
      message: `Users fetched successfully`,
      data: users,
    });
  } catch (error) {
    console.error("Get users by role error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
      error: error.message,
    });
  }
}

// Get specific user permissions (role default + user overrides)
export async function getUserPermissions(req, res) {
  try {
    const { user_id } = req.params;
    const { school_id } = req.user;

    const permissions = await schoolAdminService.getUserPermissions(
      user_id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: "User permissions fetched successfully",
      data: permissions,
    });
  } catch (error) {
    console.error("Get user permissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch user permissions",
      error: error.message,
    });
  }
}

// Save user permission overrides
export async function saveUserPermissions(req, res) {
  try {
    const { user_id, permissions } = req.body;
    const { school_id } = req.user;

    if (!user_id || !permissions) {
      return res.status(400).json({
        success: false,
        message: "user_id and permissions are required",
      });
    }

    if (!Array.isArray(permissions)) {
      return res.status(400).json({
        success: false,
        message: "permissions must be an array",
      });
    }

    const result = await schoolAdminService.saveUserPermissions(
      user_id,
      permissions,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: "User permissions saved successfully",
      data: result,
    });
  } catch (error) {
    console.error("Save user permissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save user permissions",
      error: error.message,
    });
  }
}

///////////////////////collect fee payment/////////////////////////
// ============================================
// CONTROLLER - paymentController.js final version
// ============================================

//old without transport
// export async function collectFeePayment(req, res) {
//   try {
//     const school_id = req.user.school_id;
//     const user_id = req.user.user_id;

//     const {
//       student_id,
//       installment_ids,
//       payment_mode,
//       transaction_ref,
//       payment_gateway,
//       remarks,
//     } = req.body;

//     if (!student_id) {
//       return res.status(400).json({
//         success: false,
//         message: "Student ID is required",
//       });
//     }

//     if (!Array.isArray(installment_ids) || installment_ids.length === 0) {
//       return res.status(400).json({
//         success: false,
//         message: "At least one installment is required",
//       });
//     }

//     if (!payment_mode) {
//       return res.status(400).json({
//         success: false,
//         message: "Payment mode is required",
//       });
//     }

//     const result = await schoolAdminService.collectFeePaymentService({
//       school_id,
//       student_id,
//       installment_ids,
//       payment_mode,
//       transaction_ref,
//       payment_gateway,
//       remarks,
//     });

//     return res.status(200).json({
//       success: true,
//       message: "Payment collected successfully",
//       data: result,
//     });
//   } catch (error) {
//     console.error("Fee Payment Error:", error.message);

//     const statusMap = {
//       "Student not found in this school": 404,
//       "No pending installments found": 404,
//       "Some installments are already paid or invalid": 400,
//       "Installments belong to multiple fee records": 400,
//       "Fee record not found": 404,
//     };

//     const statusCode = statusMap[error.message] || 500;

//     return res.status(statusCode).json({
//       success: false,
//       message: error.message || "Failed to collect payment",
//     });
//   }
// }

//new with transport
export async function collectFeePayment(req, res) {
  try {
    const school_id = req.user.school_id;

    const {
      student_id,
      installment_ids,
      transport_installment_ids,
      payment_mode,
      transaction_ref,
      payment_gateway,
      remarks,
    } = req.body;
    console.log(req.body)

    if (!student_id) {
      return res
        .status(400)
        .json({ success: false, message: "Student ID is required" });
    }

    const hasNormal =
      Array.isArray(installment_ids) && installment_ids.length > 0;
    const hasTransport =
      Array.isArray(transport_installment_ids) &&
      transport_installment_ids.length > 0;

    if (!hasNormal && !hasTransport) {
      return res
        .status(400)
        .json({
          success: false,
          message: "At least one installment is required",
        });
    }

    if (!payment_mode) {
      return res
        .status(400)
        .json({ success: false, message: "Payment mode is required" });
    }

    const result = await schoolAdminService.collectFeePaymentService({
      school_id,
      student_id,
      installment_ids: installment_ids || [],
      transport_installment_ids: transport_installment_ids || [],
      payment_mode,
      transaction_ref,
      payment_gateway,
      remarks,
    });

    return res.status(200).json({
      success: true,
      message: "Payment collected successfully",
      data: result,
    });
  } catch (error) {
    console.error("Fee Payment Error:", error.message);

    const statusMap = {
      "Student not found in this school": 404,
      "No pending installments found": 404,
      "No pending transport installments found": 404,
      "Some installments are already paid or invalid": 400,
      "Some transport installments are already paid or invalid": 400,
      "Installments belong to multiple fee records": 400,
      "Transport installments belong to multiple fee records": 400,
      "Fee record not found": 404,
      "Transport fee record not found": 404,
      "At least one installment is required": 400,
    };

    const statusCode = statusMap[error.message] || 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to collect payment",
    });
  }
}

///////////////////////////homework///////////////////////////////////////
export async function createTeacherHomework(req, res) {
  try {
    const result = await schoolAdminService.createHomework(req);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    console.error("createTeacherHomework error:", err.message);

    if (
      err.message === "Required fields missing" ||
      err.message === "Due date cannot be in the past" ||
      err.message === "No students found for this class & section" ||
      err.message === "Only PDF files are allowed"
    ) {
      return res.status(400).json({ success: false, message: err.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function getHomeworks(req, res) {
  try {
    const { school_id, role, teacher_id } = req.user;
    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const data = await schoolAdminService.getHomeworksService({
      school_id,
      role,
      teacher_id,
      baseUrl,
    });

    return res.json({ success: true, data });
  } catch (err) {
    console.error("getHomeworks error:", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function getHomeworkById(req, res) {
  try {
    const { homework_id } = req.query;
    const { school_id, role, teacher_id } = req.user;
    const baseUrl = `${req.protocol}://${req.get("host")}`;

    if (!homework_id) {
      return res
        .status(400)
        .json({ success: false, message: "Homework ID required" });
    }

    const data = await schoolAdminService.getHomeworkByIdService({
      homework_id,
      school_id,
      role,
      teacher_id,
      baseUrl,
    });

    return res.json({ success: true, data });
  } catch (err) {
    console.error("getHomeworkById error:", err.message);

    if (err.message === "Homework not found") {
      return res.status(404).json({ success: false, message: err.message });
    }
    if (err.message === "Access denied") {
      return res.status(403).json({ success: false, message: err.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

////////////////////////////Co-scholastic api with marksheet generation api//////////////////////////////////////

export async function createCoScholasticGrade(req, res) {
  try {
    const { school_id, user_id } = req.user;

    const data = await schoolAdminService.createCoScholasticGradeService({
      school_id,
      ...req.body,
    });

    res.status(201).json({
      success: true,
      message: "Co-scholastic grade added successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getCoScholasticGrades(req, res) {
  try {
    const { school_id } = req.user;
    const { student_id, academic_year, term, subject_id } = req.query;

    const data = await schoolAdminService.getCoScholasticGradesService({
      school_id,
      student_id,
      academic_year,
      term,
      subject_id,
    });

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateCoScholasticGrade(req, res) {
  try {
    const { school_id } = req.user;
    const { grade_id } = req.params;

    const data = await schoolAdminService.updateCoScholasticGradeService({
      school_id,
      grade_id,
      ...req.body,
    });

    res.json({
      success: true,
      message: "Co-scholastic grade updated successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function deleteCoScholasticGrade(req, res) {
  try {
    const { school_id } = req.user;
    const { grade_id } = req.params;

    await schoolAdminService.deleteCoScholasticGradeService({
      school_id,
      grade_id,
    });

    res.json({
      success: true,
      message: "Co-scholastic grade deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

//new for cbse only
export async function generateMarksheet(req, res) {
  try {
    const { school_id } = req.user;
    const { student_id, academic_year } = req.query;

    if (!student_id) {
      return res.status(400).json({
        success: false,
        message: "student_id query param is required",
      });
    }

    if (!academic_year) {
      return res.status(400).json({
        success: false,
        message: "academic_year query param is required (e.g. 2024-25)",
      });
    }

    const data = await schoolAdminService.generateMarksheet(
      parseInt(student_id), // string se number mein convert karo
      school_id,
      academic_year,
    );

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("Marksheet error:", error.message);

    if (error.message === "Student not found") {
      return res.status(404).json({ success: false, message: error.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

//old
// export async function generateMarksheet(req, res) {
//   try {
//     const { school_id } = req.user;
//     const { student_id, academic_year } = req.query;

//     if (!student_id || !academic_year) {
//       return res.status(400).json({
//         success: false,
//         message: "student_id and academic_year are required",
//       });
//     }

//     const data = await schoolAdminService.generateMarksheetService({
//       school_id,
//       student_id,
//       academic_year,
//     });

//     res.json({
//       success: true,
//       data,
//     });
//   } catch (error) {
//     res.status(400).json({
//       success: false,
//       message: error.message,
//     });
//   }
// }

//////////////////////admit card////////////////////////////////

export async function generateAdmitCard(req, res) {
  try {
    const { school_id } = req.user;
    const { exam_id, class_id, section_id, student_id } = req.query;

    // Validations
    if (!exam_id || !class_id || !section_id) {
      return res.status(400).json({
        success: false,
        message: "exam_id, class_id, and section_id are required",
      });
    }

    const data = await schoolAdminService.generateAdmitCardService({
      school_id,
      exam_id,
      class_id,
      section_id,
      student_id, // Optional - for single student
    });

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

//////////////////////////////////////Transport fee/////////////////////////////////////

// ============================================================
// ROUTE CONTROLLERS
// ============================================================

export async function createRoute(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.createRouteService(
      school_id,
      req.body,
    );
    return res
      .status(201)
      .json({
        success: true,
        message: "Route created successfully",
        data: result,
      });
  } catch (error) {
    console.error("createRoute Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function updateRoute(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.updateRouteService(
      school_id,
      req.body,
    );
    return res
      .status(200)
      .json({
        success: true,
        message: "Route updated successfully",
        data: result,
      });
  } catch (error) {
    console.error("updateRoute Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function deleteRoute(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.deleteRouteService(
      school_id,
      req.body,
    );
    return res
      .status(200)
      .json({
        success: true,
        message: "Route deleted successfully",
        data: result,
      });
  } catch (error) {
    console.error("deleteRoute Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function getRoutes(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.getRoutesService(school_id);
    return res
      .status(200)
      .json({
        success: true,
        message: "Routes fetched successfully",
        data: result,
      });
  } catch (error) {
    console.error("getRoutes Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

// ============================================================
// STOP CONTROLLERS
// ============================================================

export async function createStop(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.createStopService(
      school_id,
      req.body,
    );
    return res
      .status(201)
      .json({
        success: true,
        message: "Stop created successfully",
        data: result,
      });
  } catch (error) {
    console.error("createStop Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function updateStop(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.updateStopService(
      school_id,
      req.body,
    );
    return res
      .status(200)
      .json({
        success: true,
        message: "Stop updated successfully",
        data: result,
      });
  } catch (error) {
    console.error("updateStop Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function deleteStop(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.deleteStopService(
      school_id,
      req.body,
    );
    return res
      .status(200)
      .json({
        success: true,
        message: "Stop deleted successfully",
        data: result,
      });
  } catch (error) {
    console.error("deleteStop Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function getStops(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.getStopsService(
      school_id,
      req.query,
    );
    return res
      .status(200)
      .json({
        success: true,
        message: "Stops fetched successfully",
        data: result,
      });
  } catch (error) {
    console.error("getStops Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

// ============================================================
// STUDENT TRANSPORT CONTROLLERS
// ============================================================

export async function assignStudentTransport(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.assignStudentTransportService(
      school_id,
      req.body,
    );
    return res
      .status(201)
      .json({
        success: true,
        message: "Transport assigned successfully",
        data: result,
      });
  } catch (error) {
    console.error("assignStudentTransport Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function discontinueStudentTransport(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.discontinueStudentTransportService(
      school_id,
      req.body,
    );
    return res
      .status(200)
      .json({
        success: true,
        message: "Transport discontinued successfully",
        data: result,
      });
  } catch (error) {
    console.error("discontinueStudentTransport Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function getStudentTransport(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.getStudentTransportService(
      school_id,
      req.query,
    );
    return res
      .status(200)
      .json({
        success: true,
        message: "Student transport fetched successfully",
        data: result,
      });
  } catch (error) {
    console.error("getStudentTransport Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function getRouteStudents(req, res) {
  try {
    const school_id = req.user.school_id;
    const result = await schoolAdminService.getRouteStudentsService(
      school_id,
      req.query,
    );
    return res
      .status(200)
      .json({
        success: true,
        message: "Route students fetched successfully",
        data: result,
      });
  } catch (error) {
    console.error("getRouteStudents Error:", error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
}

export async function getDashboardStats(req, res) {
  try {
    const { school_id } = req.user;

    const stats = await schoolAdminService.getDashboardStatsService(school_id);

    return res.status(200).json({
      success: true,
      message: "Dashboard stats fetched successfully",
      data: stats,
    });
  } catch (error) {
    console.error("Dashboard Stats Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error. Please try again later.",
    });
  }
}

////////////////////////academic year//////////////////
// Get all academic years
export async function getAcademicYears(req, res) {
  try {
     const { school_id } = req.user;

    const result = await schoolAdminService.getAcademicYearsService(school_id);

    return res.status(200).json({
      success: true,
      message: "Academic years fetched successfully",
      data: result
    });

  } catch (error) {
    console.error("Get Academic Years Error:", error.message);

    if (error.message.includes("not found") || error.message.includes("No academic")) {
      return res.status(404).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
}
