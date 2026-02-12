import * as schoolAdminService from "./schooladmin.service.js";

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
    const school_id = req.user.school_id; // come from Auth middleware se milega
    const { page, limit } = req.query;

    const result = await schoolAdminService.getTotalStudentsListService(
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
    return res
      .status(201)
      .json({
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
    const { section_id, class_id, section_name } = req.body;
    const school_id = req.user.school_id;

    if (!section_id) {
      return res.status(400).json({
        success: false,
        message: "section_id is required",
      });
    }

    const updated = await schoolAdminService.updateSectionService(
      section_id,
      school_id,
      { class_id, section_name },
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Section not found or not updated",
      });
    }

    res.json({
      success: true,
      message: "Section updated successfully",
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
    const { subject_name } = req.body;

    if (!subject_name) {
      return res.status(400).json({
        success: false,
        message: "subject_name is required",
      });
    }

    const result = await schoolAdminService.createSubjectService(
      school_id,
      subject_name,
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
    const { subject_id, subject_name } = req.body;

    if (!subject_id) {
      return res.status(400).json({
        success: false,
        message: "subject_id is required",
      });
    }

    await schoolAdminService.updateSubjectService(
      subject_id,
      subject_name,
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

//******************student view fee controller here*******************

export async function getStudentFees(req, res) {
  try {
    const school_id = req.user.school_id; // this we get From JWT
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

//cl version
// export async function collectFeePayment(req, res) {
//   try {
//     const school_id = req.user.school_id; // this comes From JWT
//     // const accountant_id = req.user.user_id; // Who is collecting payment not adding currently

//     const {
//       student_id,
//       student_fee_id,
//       installment_ids, //here we send Array of installment IDs to pay
//       payment_mode,
//       transaction_ref,
//       payment_gateway,
//       remarks
//     } = req.body;

//     // Validation
//     if (!student_id || !student_fee_id || !installment_ids || installment_ids.length === 0) {
//       return res.status(400).json({
//         success: false,
//         message: 'Student ID, Fee ID and Installment IDs are required'
//       });
//     }

//     if (!payment_mode) {
//       return res.status(400).json({
//         success: false,
//         message: 'Payment mode is required'
//       });
//     }

//     const result = await schoolAdminService.collectFeePaymentService({
//       school_id,
//       student_id,
//       student_fee_id,
//       installment_ids,
//       payment_mode,
//       transaction_ref,
//       payment_gateway,
//       remarks
//       //accountant_id
//     });

//     return res.status(200).json({
//       success: true,
//       message: 'Payment collected successfully',
//       data: result
//     });

//   } catch (error) {
//     console.error('Fee Payment Error:', error.message);

//     return res.status(500).json({
//       success: false,
//       message: error.message || 'Failed to collect payment'
//     });
//   }
// }

//here we  Get all students for dropdown, currently not using in manual fee submit

//ch version
export async function collectFeePayment(req, res) {
  try {
    const school_id = req.user.school_id; // JWT se aa raha hai

    const {
      student_id,
      installment_ids, // 🔥 ONLY this is required for fee identity
      payment_mode,
      transaction_ref,
      payment_gateway,
      remarks,
    } = req.body;

    /* ===========================
       Validation (UPDATED)
    ============================ */

    if (!student_id) {
      return res.status(400).json({
        success: false,
        message: "Student ID is required",
      });
    }

    if (!Array.isArray(installment_ids) || installment_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one installment is required",
      });
    }

    if (!payment_mode) {
      return res.status(400).json({
        success: false,
        message: "Payment mode is required",
      });
    }

    /* ===========================
       Service Call
    ============================ */

    const result = await schoolAdminService.collectFeePaymentService({
      school_id,
      student_id,
      installment_ids,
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

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to collect payment",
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

// Getting student fees here
export async function getStudentFeesForAccountant(req, res) {
  try {
    const school_id = req.user.school_id;
    const student_id = parseInt(req.params.student_id);

    if (isNaN(student_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const result = await schoolAdminService.getStudentFeesForAccountantService(
      student_id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get Student Fees Error:", error.message);

    if (
      error.message === "Student not found or does not belong to this school"
    ) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch student fees",
    });
  }
}

export async function getStudentFeesForManualPayment(req, res) {
  try {
    const school_id = req.user.school_id;
    const { class_id, section_id, student_id } = req.query;

    if (!class_id || !section_id || !student_id) {
      return res.status(400).json({
        success: false,
        message: "class_id, section_id and student_id are required",
      });
    }

    const result = await schoolAdminService.getStudentFeesForAccountantService(
      class_id,
      section_id,
      student_id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get Student Fees Error:", error.message);

    if (
      error.message === "Student not found or does not belong to this school"
    ) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch student fees",
    });
  }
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

export async function createTeacherHomework(req, res) {
  try {
    const result = await schoolAdminService.createHomework(req);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
}

export async function updateTeacherHomework(req, res) {
  try {
    const result = await schoolAdminService.updateHomework(req);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
}

export async function deleteTeacherHomework(req, res) {
  try {
    await schoolAdminService.deleteHomework(req);
    res.json({ success: true, message: "Homework deleted" });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
}

export async function submitHomework(req, res) {
  try {
    const result = await schoolAdminService.submitHomework(req);
    res.status(200).json({
      success: true,
      message: "Homework submitted successfully",
      data: result,
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function getStudentHomeworkSubjectWise(req, res) {
  const { student_id, school_id } = req.user;

  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const data = await schoolAdminService.getStudentHomeworkSubjectWiseService({
    student_id,
    school_id,
    baseUrl,
  });

  return res.json({
    success: true,
    data,
  });
}

export async function deleteStudentHomeworkPermanently(req, res) {
  const { homework_id } = req.body;
  const { school_id } = req.user;

  const result = await schoolAdminService.deleteStudentHomeworkPermanentService(
    {
      homework_id,
      student_id,
      school_id,
    },
  );

  return res.json({
    success: true,
    message: "Homework submission permanently deleted",
    data: result,
  });
}

export async function getTeacherHomeworkByTeacherId(req, res) {
  const { school_id } = req.user;
  const { teacher_id } = req.query;

  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const data = await schoolAdminService.getTeacherHomeworksService({
    teacher_id,
    school_id,
    baseUrl,
  });

  return res.json({
    success: true,
    data,
  });
}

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
    const { academic_year, exam_type_id, status } = req.query;

    const data = await schoolAdminService.getExamsService({
      school_id,
      academic_year,
      exam_type_id,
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
    console.log(schoolId)

    const result = await schoolAdminService.getSchoolAdminProfileService(
      schoolId
    );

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
    const result = await schoolAdminService.getStudentByIdService(req.query, req);

    return res.status(200).json({
      success: true,
      message: "Student details get successfully",
      data: result
    });
    
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
}


