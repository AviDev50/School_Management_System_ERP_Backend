import db from "../../config/db.js";
import bcrypt from "bcrypt";
import * as schoolAdminModel from "./schooladmin.model.js";
import { generateReceiptHTML } from "../helper/receiptTemplate.js";
import pushNotificationService from "../helper/pushNotificationService.js";
import {
  getFeeByClassAndFeeHead,
  assignFeeToSingleStudent,
  getFeeInstallmentTemplate,
  createStudentInstallmentsFromTemplate,
} from "../helper/feeHelper.js";
import {
  buildUpdateQuery,
  deleteOldFileIfReplaced,
} from "../../utils/updateBuilder.js";

// Common function for all
export async function registerUserService(data, connection) {
  const existing = await schoolAdminModel.findUserByEmailAndSchool(
    data.user_email,
    data.school_id,
    connection,
  );

  if (existing.length > 0) {
    throw new Error("Email already exists");
  }

  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash(data.password, saltRounds);

  const userData = {
    school_id: data.school_id,
    name: data.name,
    user_email: data.user_email,
    password: hashedPassword,
    role: data.role,
  };

  return await schoolAdminModel.insertUser(userData, connection);
}

export async function registerTeacherService(data) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      school_id,
      name,
      user_email,
      password,
      qualification,
      father_name,
      mother_name,
      mobile_number,
      address,
      experience_years,
      joining_date,
      teacher_photo,
      aadhar_card,
    } = data;

    const requiredFields = {
      school_id,
      name,
      user_email,
      password,
      qualification,
      father_name,
      mother_name,
      mobile_number,
      address,
      experience_years,
      joining_date,
      teacher_photo,
      aadhar_card,
    };

    const missingFields = Object.keys(requiredFields).filter(
      (field) => !requiredFields[field],
    );

    const user_id = await registerUserService(
      {
        name,
        user_email,
        password,
        role: "teacher",
        school_id,
      },
      connection,
    );

    await schoolAdminModel.createTeacher(
      {
        school_id,
        user_id,
        qualification,
        father_name,
        mother_name,
        mobile_number,
        address,
        experience_years,
        joining_date,
        teacher_photo,
        aadhar_card,
      },
      connection,
    );

    await connection.commit();
    return { user_id };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function registerStudentService(data) {
  const connection = await db.getConnection();

  const {
    name,
    user_email,
    password,
    school_id,
    section_id,
    class_id,
    admission_no,
    gender,
    dob,
    mobile_number,
    father_name,
    mother_name,
    address,
    religion,
  } = data;

  const requiredFields = {
    name,
    user_email,
    password,
    school_id,
    section_id,
    class_id,
    admission_no,
    gender,
    dob,
    mobile_number,
    father_name,
    mother_name,
    address,
    religion,
  };

  const missingFields = Object.keys(requiredFields).filter(
    (field) => !requiredFields[field],
  );

  if (missingFields.length > 0) {
    throw new Error(`Missing required fields: ${missingFields.join(", ")}`);
  }

  let { selected_fee_heads, academic_year } = data;

  if (typeof selected_fee_heads === "string") {
    try {
      selected_fee_heads = JSON.parse(selected_fee_heads); //here we takes js string and convert it into a js object
    } catch (e) {
      selected_fee_heads = [];
    }
  }

  //here for safety we takes empty array for fee_heads
  if (!Array.isArray(selected_fee_heads)) {
    selected_fee_heads = [];
  }

  try {
    await connection.beginTransaction();

    const {
      name,
      user_email,
      password,
      school_id,
      section_id,
      class_id,
      admission_no,
      gender,
      dob,
      mobile_number,
      father_name,
      mother_name,
      address,
      student_photo,
      aadhar_card,
      father_photo,
      mother_photo,
      religion,
    } = data;
    console.log("Parsed fee heads:", selected_fee_heads);
    console.log(data);

    // here we Create user
    const user_id = await registerUserService(
      {
        name,
        user_email,
        password,
        role: "student",
        school_id,
      },
      connection,
    );

    // here we Create student
    const student_id = await schoolAdminModel.createStudent(
      {
        school_id,
        user_id,
        section_id,
        class_id,
        admission_no,
        gender,
        dob,
        mobile_number,
        father_name,
        mother_name,
        address,
        student_photo,
        aadhar_card,
        father_photo,
        mother_photo,
        religion,
      },
      connection,
    );

    // here we Assign fees
    for (const fee_head_id of selected_fee_heads) {
      //here we get fee structure
      const fee = await getFeeByClassAndFeeHead(
        school_id,
        class_id,
        fee_head_id,
        academic_year,
        connection,
      );

      if (!fee) continue;

      const studentFee = await assignFeeToSingleStudent(
        student_id,
        fee.fee_id,
        academic_year,
        class_id,
        fee.total_amount,
        connection,
      );

      const student_fee_id = studentFee.id;

      //here we copy installments
      const installments = await getFeeInstallmentTemplate(
        fee.fee_id,
        connection,
      );

      await createStudentInstallmentsFromTemplate(
        student_fee_id,
        installments,
        connection,
      );
    }

    await connection.commit();

    return {
      student_id,
      user_id,
      fees_assigned: selected_fee_heads.length,
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function registerAccountantService(data) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      name,
      user_email,
      password,
      school_id,
      qualification,
      mobile_number,
      experience_years,
      address,
      father_name,
      mother_name,
      accountant_photo,
      aadhar_card,
    } = data;

    const requiredFields = {
      name,
      user_email,
      password,
      school_id,
      qualification,
      mobile_number,
      experience_years,
      address,
      father_name,
      mother_name,
      accountant_photo,
      aadhar_card,
    };

    const missingFields = Object.keys(requiredFields).filter(
      (field) => !requiredFields[field],
    );

    if (missingFields.length > 0) {
      throw new Error(`Missing required fields: ${missingFields.join(", ")}`);
    }

    const user_id = await registerUserService(
      {
        name,
        user_email,
        password,
        role: "accountant",
        school_id,
      },
      connection,
    );

    await schoolAdminModel.createAccountant(
      {
        school_id,
        user_id,
        qualification,
        mobile_number,
        experience_years,
        address,
        father_name,
        mother_name,
        accountant_photo,
        aadhar_card,
      },
      connection,
    );

    await connection.commit();
    return { user_id };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function getTotalStudentsListService(data, req) {
  const { school_id, page = 1, limit = 10 } = data;

  if (!school_id || isNaN(school_id)) {
    throw new Error("Valid school_id is required");
  }

  const offset = (page - 1) * limit;
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const result = await schoolAdminModel.getStudentsList({
    school_id,
    limit: Number(limit),
    offset,
  });

  const mappedResult = result.map((row) => {
    const {
      student_photo,
      father_photo,
      mother_photo,
      aadhar_card,
      ...safeData
    } = row;

    return {
      ...safeData,

      student_photo_url: student_photo
        ? `${baseUrl}/${student_photo.replace(/\\/g, "/")}`
        : null,

      father_photo_url: father_photo
        ? `${baseUrl}/${father_photo.replace(/\\/g, "/")}`
        : null,

      mother_photo_url: mother_photo
        ? `${baseUrl}/${mother_photo.replace(/\\/g, "/")}`
        : null,

      aadhar_card_url: aadhar_card
        ? `${baseUrl}/${aadhar_card.replace(/\\/g, "/")}`
        : null,
    };
  });

  const totalCount = await schoolAdminModel.getTotalStudentsCount(school_id);

  return {
    success: true,
    message: "Students list fetched successfully",
    data: mappedResult,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total: totalCount,
      totalPages: Math.ceil(totalCount / limit),
    },
  };
}

//added pagination here
export async function getTotalTeachersListService(data, req) {
  const { school_id, page = 1, limit = 10 } = data;

  if (!school_id || isNaN(school_id)) {
    throw new Error("Valid school_id is required");
  }

  const offset = (page - 1) * limit;
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const result = await schoolAdminModel.getTeachersList({
    school_id,
    limit: Number(limit),
    offset,
  });

  const mappedResult = result.map((row) => {
    const { teacher_photo, aadhar_card, ...safeData } = row;

    return {
      ...safeData,

      teacher_photo_url: teacher_photo
        ? `${baseUrl}/${teacher_photo.replace(/\\/g, "/")}`
        : null,

      aadhar_card_url: aadhar_card
        ? `${baseUrl}/${aadhar_card.replace(/\\/g, "/")}`
        : null,
    };
  });

  const totalCount = await schoolAdminModel.getTotalTeachersCount(school_id);

  return {
    success: true,
    message: "Teachers list fetched successfully",
    data: mappedResult,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total: totalCount,
      totalPages: Math.ceil(totalCount / limit),
    },
  };
}

export async function getTotalAccountantsListService(data, req) {
  const { school_id, page = 1, limit = 10 } = data;

  if (!school_id || isNaN(school_id)) {
    throw new Error("Valid school_id is required");
  }

  const offset = (page - 1) * limit;
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const result = await schoolAdminModel.getAccountantsList({
    school_id,
    limit: Number(limit),
    offset,
  });

  const mappedResult = result.map((row) => {
    const { accountant_photo, aadhar_card, ...safeData } = row;

    return {
      ...safeData,

      accountant_photo_url: accountant_photo
        ? `${baseUrl}/${accountant_photo.replace(/\\/g, "/")}`
        : null,

      aadhar_card_url: aadhar_card
        ? `${baseUrl}/${aadhar_card.replace(/\\/g, "/")}`
        : null,
    };
  });

  const totalCount = await schoolAdminModel.getTotalAccountantsCount(school_id);

  return {
    success: true,
    message: "Accountants list fetched successfully",
    data: mappedResult,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total: totalCount,
      totalPages: Math.ceil(totalCount / limit),
    },
  };
}

export async function createClassService(school_id, data) {
  return await schoolAdminModel.createClass(school_id, data);
}

export async function updateClassService(class_id, school_id, data) {
  const updated = await schoolAdminModel.updateClass(class_id, school_id, data);

  if (!updated) {
    throw new Error("Class not found or not updated");
  }

  return true;
}

export async function getAllClassesService(school_id) {
  return await schoolAdminModel.getAllClasses(school_id);
}

export async function deleteClassService(class_id, school_id) {
  await schoolAdminModel.deleteClass(class_id, school_id);
  return true;
}

export async function createSectionService(school_id, data) {
  return await schoolAdminModel.createSection(school_id, data);
}

export async function updateSectionService(section_id, school_id, data) {
  const affectedRows = await schoolAdminModel.updateSection(
    section_id,
    school_id,
    data,
  );

  return affectedRows > 0;
}

export async function getAllSectionsService(school_id, class_id) {
  return await schoolAdminModel.getAllSections(school_id, class_id);
}

export async function deleteSectionService(section_id, school_id) {
  await schoolAdminModel.deleteSection(section_id, school_id);
  return true;
}

export async function createSubjectService(school_id, subject_name) {
  try {
    // trim to avoid "Math" vs "Math "
    // const cleanedSubjectName = subject_name.trim();

    const existingSubject = await schoolAdminModel.getSubjectByName(
      school_id,
      subject_name,
    );

    if (existingSubject) {
      throw new Error("Subject already exists");
    }

    return await schoolAdminModel.createSubject(school_id, subject_name);
  } catch (error) {
    throw error;
  }
}

export async function updateSubjectService(
  subject_id,
  subject_name,
  school_id,
) {
  await schoolAdminModel.updateSubject(subject_id, subject_name, school_id);
  return true;
}

export async function getAllSubjectsService(school_id) {
  return await schoolAdminModel.getAllSubjects(school_id);
}

export async function deleteSubjectService(subject_id, school_id) {
  await schoolAdminModel.deleteSubject(subject_id, school_id);
  return true;
}

export async function createTimetableService(data) {
  return await schoolAdminModel.createTimetable(data);
}

export async function updateTimetableService(timetable_id, school_id, data) {
  return await schoolAdminModel.updateTimetable(timetable_id, school_id, data);
}

export async function deleteTimetableService(timetable_id) {
  return await schoolAdminModel.deleteTimetable(timetable_id);
}

export async function getTimetable(school_id, class_id, section_id) {
  return await schoolAdminModel.getTimetable({
    school_id,
    class_id,
    section_id,
  });
}

export async function getStudentByIdService(student_id, school_id, req) {
  const result = await schoolAdminModel.getStudentById(
    student_id,
    class_id,
    section_id,
    school_id,
  );

  if (!result.length) return null;

  const row = result[0];
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const {
    student_photo,
    father_photo,
    mother_photo,
    aadhar_card,
    ...safeData
  } = row;

  return {
    ...safeData,

    student_photo_url: student_photo
      ? `${baseUrl}/${student_photo.replace(/\\/g, "/")}`
      : null,

    father_photo_url: father_photo
      ? `${baseUrl}/${father_photo.replace(/\\/g, "/")}`
      : null,

    mother_photo_url: mother_photo
      ? `${baseUrl}/${mother_photo.replace(/\\/g, "/")}`
      : null,

    aadhar_card_url: aadhar_card
      ? `${baseUrl}/${aadhar_card.replace(/\\/g, "/")}`
      : null,
  };
}

export async function getTeacherByIdService(teacher_id, school_id, req) {
  const result = await schoolAdminModel.getTeacherById(teacher_id, school_id);

  if (!result.length) return null;

  const row = result[0];
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const { teacher_photo, aadhar_card, ...safeData } = row;

  return {
    ...safeData,

    teacher_photo_url: teacher_photo
      ? `${baseUrl}/${teacher_photo.replace(/\\/g, "/")}`
      : null,

    aadhar_card_url: aadhar_card
      ? `${baseUrl}/${aadhar_card.replace(/\\/g, "/")}`
      : null,
  };
}

export async function getAccountantByIdService(accountant_id, school_id, req) {
  const result = await schoolAdminModel.getAccountantById(
    accountant_id,
    school_id,
  );

  if (!result.length) return null;

  const row = result[0];
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const { accountant_photo, aadhar_card, ...safeData } = row;

  return {
    ...safeData,

    accountant_photo_url: accountant_photo
      ? `${baseUrl}/${accountant_photo.replace(/\\/g, "/")}`
      : null,

    aadhar_card_url: aadhar_card
      ? `${baseUrl}/${aadhar_card.replace(/\\/g, "/")}`
      : null,
  };
}

// //here we uses new way payload filtering fields
// export async function updateFeeService(data) {
//   const { fee_id, school_id, ...rest } = data;

//   // here we remove all undefined fields using filter means if any field data not sent from frontend then we don't take that
//   const payload = Object.fromEntries(
//     Object.entries(rest).filter(([_, v]) => v !== undefined)
//   );

//   if (Object.keys(payload).length === 0) {
//     throw new Error("Nothing to update");
//   }

//   if (payload.amount !== undefined && Number(payload.amount) <= 0) {
//     throw new Error("Amount must be greater than zero");
//   }

//   await schoolAdminModel.updateFee(fee_id, school_id, payload);

//   return {
//     fee_id,
//     ...payload
//   };
// }

export async function updateStudentService(data) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { student_id, school_id } = data;

    if (!student_id) throw new Error("student_id is required");

    const oldPhotos = await schoolAdminModel.getStudentPhotosById(
      student_id,
      school_id,
      connection
    );

    // ===== USER UPDATE =====
    const userAllowedFields = ["name", "user_email", "password"];

    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }

    const { fields: userFields, values: userValues } = buildUpdateQuery(
      data,
      userAllowedFields,
    );

    if (userFields.length > 0) {
      await schoolAdminModel.updateUserByStudentId(
        student_id,
        school_id,
        userFields,
        userValues,
        connection,
      );
    }

    // ===== STUDENT UPDATE =====
    const studentAllowedFields = [
      "admission_no",
      "gender",
      "class_id",
      "section_id",
      "roll_no",
      "dob",
      "mobile_number",
      "father_name",
      "mother_name",
      "address",
      "religion",
      "student_photo",
      "aadhar_card",
      "father_photo",
      "mother_photo",
    ];

    const { fields: studentFields, values: studentValues } = buildUpdateQuery(
      data,
      studentAllowedFields,
    );

    if (studentFields.length > 0) {
      await schoolAdminModel.updateStudentById(
        student_id,
        school_id,
        studentFields,
        studentValues,
        connection,
      );
    }

    await connection.commit();

    //here we Delete old photos AFTER commit
    deleteOldFileIfReplaced(data, oldPhotos, "student_photo");
    deleteOldFileIfReplaced(data, oldPhotos, "aadhar_card");
    deleteOldFileIfReplaced(data, oldPhotos, "father_photo");
    deleteOldFileIfReplaced(data, oldPhotos, "mother_photo");

    return { student_id };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function updateTeacherService(teacher_id, data, school_id) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const oldPhotos = await schoolAdminModel.getTeacherPhotosById(
      teacher_id,
      school_id,
      connection
    );

    // ===== USER UPDATE =====
    const userAllowedFields = ["name", "user_email", "password"];

    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }

    const { fields: userFields, values: userValues } = buildUpdateQuery(
      data,
      userAllowedFields,
    );

    if (userFields.length > 0) {
      await schoolAdminModel.updateUserByTeacherId(
        teacher_id,
        school_id,
        userFields,
        userValues,
        connection,
      );
    }

    // ===== TEACHER UPDATE =====
    const teacherAllowedFields = [
      "qualification",
      "experience_years",
      "joining_date",
      "mobile_number",
      "address",
      "father_name",
      "mother_name",
      "teacher_photo",
      "aadhar_card",
    ];

    const { fields: teacherFields, values: teacherValues } = buildUpdateQuery(
      data,
      teacherAllowedFields,
    );

    if (teacherFields.length > 0) {
      await schoolAdminModel.updateTeacherById(
        teacher_id,
        school_id,
        teacherFields,
        teacherValues,
        connection,
      );
    }

    await connection.commit();

    //here we Delete old photos
    deleteOldFileIfReplaced(data, oldPhotos, "teacher_photo");
    deleteOldFileIfReplaced(data, oldPhotos, "aadhar_card");

    return { teacher_id };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function updateAccountantService(
  accountant_id,
  data,
  school_id
) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const oldPhotos = await schoolAdminModel.getAccountantPhotosById(
      accountant_id,
      school_id,
      connection
    );

    // ===== USER UPDATE =====
    const userAllowedFields = ["name", "user_email", "password"];

    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }

    const { fields: userFields, values: userValues } = buildUpdateQuery(
      data,
      userAllowedFields,
    );

    if (userFields.length > 0) {
      await schoolAdminModel.updateUserByAccountantId(
        accountant_id,
        school_id,
        userFields,
        userValues,
        connection,
      );
    }

    // ===== ACCOUNTANT UPDATE =====
    const accountantAllowedFields = [
      "qualification",
      "mobile_number",
      "address",
      "father_name",
      "mother_name",
      "experience_years",
    ];

    const { fields: accFields, values: accValues } = buildUpdateQuery(
      data,
      accountantAllowedFields,
    );

    if (accFields.length > 0) {
      await schoolAdminModel.updateAccountantById(
        accountant_id,
        school_id,
        accFields,
        accValues,
        connection,
      );
    }

    await connection.commit();

    //here we Delete old images after commit
    deleteOldFileIfReplaced(data, oldPhotos, "accountant_photo");
    deleteOldFileIfReplaced(data, oldPhotos, "aadhar_card");

    return { accountant_id };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}


export async function deleteStudentService(student_id, school_id) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    await schoolAdminModel.softDeleteStudent(student_id, school_id, connection);

    await schoolAdminModel.softDeleteUserByStudentId(
      student_id,
      school_id,
      connection,
    );

    await connection.commit();
    return true;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function deleteTeacherService(teacher_id, school_id) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    await schoolAdminModel.softDeleteTeacher(teacher_id, school_id, connection);

    await schoolAdminModel.softDeleteUserByTeacherId(
      teacher_id,
      school_id,
      connection,
    );

    await connection.commit();
    return true;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function deleteAccountantService(accountant_id, school_id) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    await schoolAdminModel.softDeleteAccountant(
      accountant_id,
      school_id,
      connection,
    );

    await schoolAdminModel.softDeleteUserByAccountantId(
      accountant_id,
      school_id,
      connection,
    );

    await connection.commit();
    return true;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function createNoticeService(school_id, data) {
  const { title, message } = data;

  if (!school_id) {
    throw new Error("School ID is required");
  }

  if (!title || title.trim() === "") {
    throw new Error("Title is required");
  }

  if (!message || message.trim() === "") {
    throw new Error("Message is required");
  }

  const result = await schoolAdminModel.createNotice({
    school_id,
    title: title.trim(),
    message: message.trim(),
  });

  return {
    notice_id: result.insertId,
  };
}

export async function getNoticesService(school_id) {
  if (!school_id) throw new Error("School ID is required");
  return await schoolAdminModel.getNoticesBySchool({ school_id });
}

export async function getNoticeByIdService(notice_id, school_id) {
  if (!notice_id) throw new Error("Notice ID is required");

  const notice = await schoolAdminModel.getNoticeById({ notice_id, school_id });
  if (!notice) throw new Error("Notice not found");

  return notice;
}

export async function updateNoticeService(notice_id, school_id, data) {
  if (!notice_id) throw new Error("Notice ID is required");

  const allowedFields = ["title", "message", "visible_to"];
  const fields = [];
  const values = [];

  for (const key of allowedFields) {
    if (data[key]) {
      fields.push(`${key} = ?`);
      values.push(data[key]);
    }
  }

  if (fields.length === 0) {
    throw new Error("No valid fields to update");
  }

  const result = await schoolAdminModel.updateNotice({
    notice_id,
    school_id,
    fields,
    values,
  });

  if (result.affectedRows === 0) {
    throw new Error("Notice not found or unauthorized");
  }

  return true;
}

export async function deleteNoticeService(notice_id, school_id) {
  if (!notice_id) throw new Error("Notice ID is required");

  const result = await schoolAdminModel.deleteNotice({ notice_id, school_id });

  if (result.affectedRows === 0) {
    throw new Error("Notice not found or unauthorized");
  }

  return true;
}

const VALID_STATUS = ["P", "A", "L", "H", "OL"];

// export async function createStudentAttendanceService(school_id, data, user_id) {
//   const {
//     student_id,
//     class_id,
//     section_id,
//     attendance_date,
//     status,
//     remarks
//   } = data;

//   if (!student_id || !class_id || !section_id || !attendance_date || !status) {
//     throw new Error("All required fields must be provided");
//   }

//   if (!VALID_STATUS.includes(status)) {
//     throw new Error("Invalid attendance status");
//   }

//   const existing = await schoolAdminModel.checkStudentAttendanceExists(
//     student_id,
//     attendance_date
//   );

//   if (existing) {
//     throw new Error("Attendance already marked for this date");
//   }

//   return await schoolAdminModel.createAttendance({
//     school_id,
//     student_id,
//     class_id,
//     section_id,
//     attendance_date,
//     status,
//     remarks,
//     marked_by: user_id
//   });
// }

export async function createBulkAttendanceService(school_id, data, user_id) {
  const { class_id, section_id, attendance_date, students } = data;

  if (
    !class_id ||
    !section_id ||
    !attendance_date ||
    !students ||
    !Array.isArray(students)
  ) {
    throw new Error("Invalid request data");
  }

  if (students.length === 0) {
    throw new Error("No students data provided");
  }

  if (!isValidDate(attendance_date)) {
    throw new Error("Invalid date format. Use YYYY-MM-DD");
  }

  //here we Validating each student's data
  const validationErrors = [];
  students.forEach((student, index) => {
    if (!student.student_id) {
      validationErrors.push(`Row ${index + 1}: student_id is required`);
    }
    if (!student.status || !VALID_STATUS.includes(student.status)) {
      validationErrors.push(
        `Row ${index + 1}: Invalid status for student ${student.student_id}`,
      );
    }
  });

  if (validationErrors.length > 0) {
    throw new Error(`Validation errors: ${validationErrors.join(", ")}`);
  }

  //here we Call model to insert bulk data
  const result = await schoolAdminModel.bulkCreateAttendance({
    school_id,
    class_id,
    section_id,
    attendance_date,
    students,
    marked_by: user_id,
  });

  return result;
}

export async function updateBulkAttendanceService(school_id, data, user_id) {
  const { attendance_date, students } = data;

  if (!attendance_date || !Array.isArray(students)) {
    throw new Error("attendance_date and students array are required");
  }

  if (students.length === 0) {
    throw new Error("No students data provided");
  }

  if (!isValidDate(attendance_date)) {
    throw new Error("Invalid date format. Use YYYY-MM-DD");
  }

  const errors = [];

  students.forEach((s, index) => {
    if (!s.student_id) {
      errors.push(`Row ${index + 1}: student_id is required`);
    }

    // status optional, but if present must be valid
    if (s.status !== undefined && !VALID_STATUS.includes(s.status)) {
      errors.push(
        `Row ${index + 1}: Invalid status for student ${s.student_id}`,
      );
    }
  });

  if (errors.length > 0) {
    throw new Error(errors.join(", "));
  }

  return await schoolAdminModel.bulkUpdateAttendance({
    school_id,
    attendance_date,
    students,
    marked_by: user_id,
  });
}

// here we define Helper function
function isValidDate(dateString) {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateString)) return false;

  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
}

export async function getStudentsListService(school_id, class_id, section_id) {
  const classInfo = await schoolAdminModel.getClassSectionInfo(
    class_id,
    section_id,
  );

  if (!classInfo) {
    throw new Error("Class or section not found");
  }

  const students = await schoolAdminModel.getStudentsByClassSection(
    school_id,
    class_id,
    section_id,
  );

  return {
    class_info: {
      class_id: parseInt(class_id),
      class_name: classInfo.class_name,
      section_id: parseInt(section_id),
      section_name: classInfo.section_name,
    },
    students,
    total_students: students.length,
  };
}

// export async function getStudentAttendanceService(school_id, filters) {
//   return await schoolAdminModel.getAttendance(school_id, filters);
// }

export async function updateStudentAttendanceService(
  attendance_id,
  school_id,
  data,
) {
  if (data.status && !VALID_STATUS.includes(data.status)) {
    throw new Error("Invalid attendance status");
  }

  const updated = await schoolAdminModel.updateAttendance(
    attendance_id,
    school_id,
    data,
  );

  if (!updated) {
    throw new Error("Attendance not found");
  }

  return updated;
}

export async function deleteStudentAttendanceService(attendance_id, school_id) {
  const deleted = await schoolAdminModel.deleteAttendance(
    attendance_id,
    school_id,
  );

  if (!deleted) {
    throw new Error("Attendance not found");
  }
}

//const VALID_STATUS = ["P", "A", "L", "H", "OL"];

export async function createTeacherAttendanceService(
  school_id,
  data,
  marked_by,
) {
  const { teacher_id, attendance_date, status, remarks } = data;

  if (!teacher_id || !attendance_date || !status) {
    throw new Error("Required fields missing");
  }

  if (!VALID_STATUS.includes(status)) {
    throw new Error("Invalid attendance status");
  }

  const exists = await schoolAdminModel.checkTeacherAttendanceExists(
    teacher_id,
    attendance_date,
  );

  if (exists) {
    throw new Error("Attendance already marked for this date");
  }

  return await schoolAdminModel.createTeacherAttendance({
    school_id,
    teacher_id,
    attendance_date,
    status,
    remarks,
    marked_by,
  });
}

export async function getTeacherAttendanceService(school_id, filters) {
  const { attendance_date } = filters;

  if (!attendance_date) {
    throw new Error("attendance_date is required");
  }

  return await schoolAdminModel.getTeacherAttendance(school_id, filters);
}

export async function updateTeacherAttendanceService(
  attendance_id,
  school_id,
  data,
) {
  if (data.status && !VALID_STATUS.includes(data.status)) {
    throw new Error("Invalid attendance status");
  }

  const updated = await schoolAdminModel.updateTeacherAttendance(
    attendance_id,
    school_id,
    data,
  );

  if (!updated) {
    throw new Error("Attendance record not found");
  }
}

export async function deleteTeacherAttendanceService(attendance_id, school_id) {
  const deleted = await schoolAdminModel.deleteTeacherAttendance(
    attendance_id,
    school_id,
  );

  if (!deleted) {
    throw new Error("Attendance record not found");
  }
}

export async function createAccountantAttendanceService(
  school_id,
  data,
  marked_by,
) {
  const { accountant_id, attendance_date, status, remarks } = data;

  if (!accountant_id || !attendance_date || !status) {
    throw new Error("Required fields missing");
  }

  if (!VALID_STATUS.includes(status)) {
    throw new Error("Invalid attendance status");
  }

  const exists = await schoolAdminModel.checkAccountantAttendanceExists(
    accountant_id,
    attendance_date,
  );

  if (exists) {
    throw new Error("Attendance already marked for this date");
  }

  return await schoolAdminModel.createAccountantAttendance({
    school_id,
    accountant_id,
    attendance_date,
    status,
    remarks,
    marked_by,
  });
}

export async function getAccountantAttendanceService(school_id, filters) {
  const { attendance_date } = filters;

  if (!attendance_date) {
    throw new Error("attendance_date is required");
  }

  return await schoolAdminModel.getAccountantAttendance(school_id, filters);
}

export async function updateAccountantAttendanceService(
  attendance_id,
  school_id,
  data,
) {
  if (data.status && !VALID_STATUS.includes(data.status)) {
    throw new Error("Invalid attendance status");
  }

  const updated = await schoolAdminModel.updateAccountantAttendance(
    attendance_id,
    school_id,
    data,
  );

  if (!updated) {
    throw new Error("Attendance record not found");
  }
}

export async function deleteAccountantAttendanceService(
  attendance_id,
  school_id,
) {
  const deleted = await schoolAdminModel.deleteAccountantAttendance(
    attendance_id,
    school_id,
  );

  if (!deleted) {
    throw new Error("Attendance record not found");
  }
}

export async function getAllClassListService(school_id) {
  if (!school_id) {
    throw new Error("school_id is required");
  }

  const rows = await schoolAdminModel.getAllClassListById(school_id);

  return rows;
}

export async function getStudentsForAttendanceService(
  school_id,
  class_id,
  section_id,
  date,
) {
  const students =
    await schoolAdminModel.getStudentsByClassSectionForAttendance(
      school_id,
      class_id,
      section_id,
      date,
    );

  return {
    date: date,
    class_id: parseInt(class_id),
    section_id: parseInt(section_id),
    total_students: students.length,
    students: students,
  };
}

export async function createFeeHeadService(data) {
  const { school_id, head_name, head_code, description, is_mandatory, status } =
    data;

  // Check if name already exists
  const nameExists = await schoolAdminModel.feeHeadNameExists(
    school_id,
    head_name,
  );
  if (nameExists) {
    throw new Error("Fee head with this name already exists");
  }

  // here we Check if code already exists (if provided)
  if (head_code) {
    const codeExists = await schoolAdminModel.feeHeadCodeExists(
      school_id,
      head_code,
    );
    if (codeExists) {
      throw new Error("Fee head with this code already exists");
    }
  }

  const fee_head_id = await schoolAdminModel.createFeeHead({
    school_id,
    head_name: head_name.trim(),
    head_code: head_code ? head_code.trim().toUpperCase() : null,
    description: description ? description.trim() : null,
    is_mandatory: is_mandatory || 0,
    status: status !== undefined ? status : 1,
  });

  return {
    fee_head_id,
    message: "Fee head created successfully",
  };
}

export async function getFeeHeadsService(school_id) {
  const feeHeads = await schoolAdminModel.findFeeHeadsBySchool(school_id);

  return {
    count: feeHeads.length,
    fee_heads: feeHeads,
  };
}

export async function getFeeHeadByIdService(fee_head_id, school_id) {
  const feeHead = await schoolAdminModel.findFeeHeadById(
    fee_head_id,
    school_id,
  );

  if (!feeHead) {
    throw new Error("Fee head not found");
  }

  return feeHead;
}

export async function updateFeeHeadService(fee_head_id, school_id, data) {
  const { head_name, head_code, description, is_mandatory, status } = data;

  const existing = await schoolAdminModel.findFeeHeadById(
    fee_head_id,
    school_id,
  );
  if (!existing) {
    throw new Error("Fee head not found");
  }

  // here we Check if new name conflicts with another fee head
  const nameExists = await schoolAdminModel.feeHeadNameExists(
    school_id,
    head_name,
    fee_head_id,
  );
  if (nameExists) {
    throw new Error("Fee head with this name already exists");
  }

  //here we Check if new code conflicts with another fee head
  if (head_code) {
    const codeExists = await schoolAdminModel.feeHeadCodeExists(
      school_id,
      head_code,
      fee_head_id,
    );
    if (codeExists) {
      throw new Error("Fee head with this code already exists");
    }
  }

  const updated = await schoolAdminModel.updateFeeHead(fee_head_id, school_id, {
    head_name: head_name.trim(),
    head_code: head_code ? head_code.trim().toUpperCase() : null,
    description: description ? description.trim() : null,
    is_mandatory:
      is_mandatory !== undefined ? is_mandatory : existing.is_mandatory,
    status: status !== undefined ? status : existing.status,
  });

  if (!updated) {
    throw new Error("Failed to update fee head");
  }

  return {
    message: "Fee head updated successfully",
  };
}

export async function deleteFeeHeadService(fee_head_id, school_id) {
  const existing = await schoolAdminModel.findFeeHeadById(
    fee_head_id,
    school_id,
  );
  if (!existing) {
    throw new Error("Fee head not found");
  }

  const inUse = await schoolAdminModel.isFeeHeadInUse(fee_head_id, school_id);
  if (inUse) {
    throw new Error(
      "Cannot delete fee head as it is already assigned to fees. Please deactivate it instead.",
    );
  }

  const deleted = await schoolAdminModel.softDeleteFeeHead(
    fee_head_id,
    school_id,
  );

  if (!deleted) {
    throw new Error("Failed to delete fee head");
  }

  return {
    message: "Fee head deleted successfully",
  };
}

export async function createFineRuleService(data) {
  const {
    school_id,
    rule_name,
    fine_type,
    fine_amount,
    grace_period_days,
    max_fine_cap,
    applicable_to,
    fee_head_id,
    status,
  } = data;

  //here we Validate rule name doesn't exist
  const nameExists = await schoolAdminModel.fineRuleNameExists(
    school_id,
    rule_name,
  );
  if (nameExists) {
    throw new Error("Fine rule with this name already exists");
  }

  //here we Validate fee_head_id if applicable_to is specific_fee_head
  if (applicable_to === "specific_fee_head") {
    if (!fee_head_id) {
      throw new Error(
        "fee_head_id is required when applicable_to is specific_fee_head",
      );
    }

    const feeHead = await schoolAdminModel.findFeeHeadById(
      fee_head_id,
      school_id,
    );
    if (!feeHead) {
      throw new Error("Invalid fee_head_id");
    }
  }

  //here we Validate grace_period_days
  if (grace_period_days < 0) {
    throw new Error("Grace period days cannot be negative");
  }

  //here we Validate fine_amount
  if (fine_amount <= 0) {
    throw new Error("Fine amount must be greater than 0");
  }

  //here we Validate max_fine_cap
  if (max_fine_cap && max_fine_cap < fine_amount) {
    throw new Error("Maximum fine cap cannot be less than fine amount");
  }

  const fine_rule_id = await schoolAdminModel.createFineRule({
    school_id,
    rule_name: rule_name.trim(),
    fine_type,
    fine_amount,
    grace_period_days: grace_period_days || 0,
    max_fine_cap: max_fine_cap || null,
    applicable_to: applicable_to || "all_fees",
    fee_head_id: applicable_to === "specific_fee_head" ? fee_head_id : null,
    status: status !== undefined ? status : 1,
  });

  return {
    fine_rule_id,
    message: "Fine rule created successfully",
  };
}

export async function getFineRulesService(school_id, includeInactive = false) {
  const fineRules = await schoolAdminModel.findFineRulesBySchool(
    school_id,
    includeInactive,
  );

  return {
    count: fineRules.length,
    fine_rules: fineRules,
  };
}

export async function getFineRuleByIdService(fine_rule_id, school_id) {
  const fineRule = await schoolAdminModel.findFineRuleById(
    fine_rule_id,
    school_id,
  );

  if (!fineRule) {
    throw new Error("Fine rule not found");
  }

  return fineRule;
}

export async function updateFineRuleService(fine_rule_id, school_id, data) {
  const {
    rule_name,
    fine_type,
    fine_amount,
    grace_period_days,
    max_fine_cap,
    applicable_to,
    fee_head_id,
    status,
  } = data;

  const existing = await schoolAdminModel.findFineRuleById(
    fine_rule_id,
    school_id,
  );
  if (!existing) {
    throw new Error("Fine rule not found");
  }

  //here we Validate rule name doesn't conflict
  const nameExists = await schoolAdminModel.fineRuleNameExists(
    school_id,
    rule_name,
    fine_rule_id,
  );
  if (nameExists) {
    throw new Error("Fine rule with this name already exists");
  }

  //here we Validate fee_head_id if applicable_to is specific_fee_head
  if (applicable_to === "specific_fee_head") {
    if (!fee_head_id) {
      throw new Error(
        "fee_head_id is required when applicable_to is specific_fee_head",
      );
    }

    const feeHead = await schoolAdminModel.findFeeHeadById(
      fee_head_id,
      school_id,
    );
    if (!feeHead) {
      throw new Error("Invalid fee_head_id");
    }
  }

  // here we Validate grace_period_days
  if (grace_period_days < 0) {
    throw new Error("Grace period days cannot be negative");
  }

  // here we Validate fine_amount
  if (fine_amount <= 0) {
    throw new Error("Fine amount must be greater than 0");
  }

  // here we Validate max_fine_cap
  if (max_fine_cap && max_fine_cap < fine_amount) {
    throw new Error("Maximum fine cap cannot be less than fine amount");
  }

  const updated = await schoolAdminModel.updateFineRule(
    fine_rule_id,
    school_id,
    {
      rule_name: rule_name.trim(),
      fine_type,
      fine_amount,
      grace_period_days: grace_period_days || 0,
      max_fine_cap: max_fine_cap || null,
      applicable_to: applicable_to || "all_fees",
      fee_head_id: applicable_to === "specific_fee_head" ? fee_head_id : null,
      status: status !== undefined ? status : existing.status,
    },
  );

  if (!updated) {
    throw new Error("Failed to update fine rule");
  }

  return {
    message: "Fine rule updated successfully",
  };
}

export async function deleteFineRuleService(fine_rule_id, school_id) {
  const existing = await schoolAdminModel.findFineRuleById(
    fine_rule_id,
    school_id,
  );
  if (!existing) {
    throw new Error("Fine rule not found");
  }

  const deleted = await schoolAdminModel.softDeleteFineRule(
    fine_rule_id,
    school_id,
  );

  if (!deleted) {
    throw new Error("Failed to delete fine rule");
  }

  return {
    message: "Fine rule deleted successfully",
  };
}

//****************here helper for fee service******************************
//*************helper function here for genrating installment based on frequency*********
// Generate installments based on frequency
export function generateInstallments(
  fee_frequency,
  base_amount,
  academic_year,
  start_month = 4,
) {
  const installments = [];
  const currentYear = parseInt(academic_year.split("-")[0]);

  if (fee_frequency === "monthly") {
    // 12 monthly installments (April to March)
    for (let i = 0; i < 12; i++) {
      const month = ((start_month + i - 1) % 12) + 1;
      const year = month < start_month ? currentYear + 1 : currentYear;

      installments.push({
        installment_no: i + 1,
        amount: base_amount,
        due_date: `${year}-${String(month).padStart(2, "0")}-10`, // 10th of each month
      });
    }
  } else if (fee_frequency === "quarterly") {
    // 4 quarterly installments
    const quarters = [
      { month: 4, label: "Q1" }, // April
      { month: 7, label: "Q2" }, // July
      { month: 10, label: "Q3" }, // October
      { month: 1, label: "Q4" }, // January
    ];

    quarters.forEach((quarter, index) => {
      const year = quarter.month < start_month ? currentYear + 1 : currentYear;

      installments.push({
        installment_no: index + 1,
        amount: base_amount,
        due_date: `${year}-${String(quarter.month).padStart(2, "0")}-10`,
      });
    });
  } else if (fee_frequency === "half_yearly") {
    // 2 half-yearly installments
    installments.push(
      {
        installment_no: 1,
        amount: base_amount,
        due_date: `${currentYear}-04-10`, // April
      },
      {
        installment_no: 2,
        amount: base_amount,
        due_date: `${currentYear}-10-10`, // October
      },
    );
  } else if (fee_frequency === "yearly" || fee_frequency === "one_time") {
    // 1 installment
    installments.push({
      installment_no: 1,
      amount: base_amount,
      due_date: `${currentYear}-04-10`, // April
    });
  }

  return installments;
}

//*************here fee services starts************************************
// Here we Create fee (new updated version of previous - No student assignment here)
export async function createFeeService(data) {
  const {
    school_id,
    class_id,
    fee_head_id,
    base_amount,
    fee_frequency,
    academic_year,
    status,
  } = data;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 1.here we check Validate fee_head exists
    const feeHead = await schoolAdminModel.findFeeHeadById(
      fee_head_id,
      school_id,
    );
    if (!feeHead) {
      throw new Error("Invalid fee head");
    }

    // 2.here we Check duplicate fee
    const exists = await schoolAdminModel.feeExists(
      school_id,
      class_id,
      fee_head_id,
      academic_year,
    );
    if (exists) {
      throw new Error(
        "Fee already exists for this class, fee head, and academic year",
      );
    }

    // 3.here Validate base_amount
    if (base_amount <= 0) {
      throw new Error("Base amount must be greater than 0");
    }

    // 4.here we Create fee
    const fee_id = await schoolAdminModel.createFee({
      school_id,
      class_id,
      fee_head_id,
      base_amount,
      fee_frequency,
      academic_year,
      status: status !== undefined ? status : 1,
    });

    // 5.here we Generate installment schedule
    const installmentSchedule = generateInstallments(
      fee_frequency,
      base_amount,
      academic_year,
    );

    // 6.here we Add fee_id to installments
    const installmentsWithFeeId = installmentSchedule.map((inst) => ({
      ...inst,
      fee_id,
    }));

    // 7.here we Insert installments (template only)
    await schoolAdminModel.createInstallments(installmentsWithFeeId);

    //here we REMOVED: Student assignment (steps 8-12)

    await connection.commit();

    return {
      fee_id,
      installments_created: installmentSchedule.length,
      message:
        "Fee structure created successfully. Assign to students during registration.",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Get all fees (unchanged) previous version working here
export async function getFeesService(school_id, filters = {}) {
  const fees = await schoolAdminModel.findFeesBySchool(school_id, filters);

  return {
    count: fees.length,
    fees,
  };
}

// Get available fees for class , this is new
export async function getAvailableFeesForClassService(
  school_id,
  class_id,
  academic_year,
) {
  const fees = await schoolAdminModel.findAvailableFeesForClass(
    school_id,
    class_id,
    academic_year,
  );

  return {
    count: fees.length,
    available_fees: fees,
  };
}

//Here we Get fee by ID with installments
export async function getFeeByIdService(fee_id, school_id) {
  const fee = await schoolAdminModel.findFeeById(fee_id, school_id);

  if (!fee) {
    throw new Error("Fee not found");
  }

  const installments = await schoolAdminModel.findInstallmentsByFeeId(fee_id);

  return {
    ...fee,
    installments,
  };
}

// here we Delete - Soft delete (if not assigned)
export async function deleteFeeService(fee_id, school_id) {
  const fee = await schoolAdminModel.findFeeById(fee_id, school_id);

  if (!fee) {
    throw new Error("Fee not found");
  }

  const isAssigned = await schoolAdminModel.isFeeAssigned(fee_id, school_id);

  if (isAssigned) {
    throw new Error(
      "Cannot delete fee as it is already assigned to students. Please deactivate it instead.",
    );
  }

  const deleted = await schoolAdminModel.softDeleteFee(fee_id, school_id);

  if (!deleted) {
    throw new Error("Failed to delete fee");
  }

  return {
    message: "Fee deleted successfully",
  };
}

//**********************Helper function for calculating fine for student view fee*************************
//Here we Calculate fine for an installment
export function calculateFine(installment, fineRule) {
  if (!fineRule) return 0;

  const today = new Date();
  const dueDate = new Date(installment.due_date);

  //Here we check Not overdue
  if (today <= dueDate) {
    return 0;
  }

  //Here we Calculate overdue days
  const totalDays = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
  const chargeableDays = Math.max(
    0,
    totalDays - (fineRule.grace_period_days || 0),
  );

  //Here we see Within grace period
  if (chargeableDays === 0) {
    return 0;
  }

  let fine = 0;

  //Here we Calculate based on fine type
  if (fineRule.fine_type === "per_day") {
    fine = chargeableDays * fineRule.fine_amount;
  } else if (fineRule.fine_type === "flat_monthly") {
    const months = Math.ceil(chargeableDays / 30);
    fine = months * fineRule.fine_amount;
  } else if (fineRule.fine_type === "percentage") {
    fine = (installment.amount * fineRule.fine_amount) / 100;
    //Here For percentage, multiply by number of months overdue
    const months = Math.ceil(chargeableDays / 30);
    fine = fine * months;
  }

  //Here we Apply cap if exists
  if (fineRule.max_fine_cap && fine > fineRule.max_fine_cap) {
    fine = fineRule.max_fine_cap;
  }

  return Math.round(fine * 100) / 100; //Here we Round to 2 decimals
}

//Here we Calculate status of installment
export function getInstallmentStatus(installment) {
  if (installment.status === "paid") {
    return "paid";
  }

  const today = new Date();
  const dueDate = new Date(installment.due_date);

  if (today > dueDate) {
    return "overdue";
  }

  return "pending";
}

//***************************Student view fee services here**********************************************

//Here we Get current academic year
function getCurrentAcademicYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  if (month < 4) {
    return `${year - 1}-${year.toString().slice(-2)}`;
  }
  return `${year}-${(year + 1).toString().slice(-2)}`;
}

//Here we Get student fees with fine calculation
export async function getStudentFeesService(
  student_id,
  academic_year,
  school_id,
) {
  // 1.Here we Get student info
  const studentInfo = await schoolAdminModel.getStudentInfo(
    student_id,
    school_id,
  );

  if (!studentInfo) {
    throw new Error("Student not found");
  }

  // 2.Here we Determine academic year
  const currentYear = academic_year || getCurrentAcademicYear();
  console.log(getCurrentAcademicYear);

  // 3.Here we  Get student's fees
  const studentFees = await schoolAdminModel.getStudentFees(
    studentInfo.class_id,
    studentInfo.section_id,
    student_id,
    currentYear,
  );
  console.log(student_id);

  if (studentFees.length === 0) {
    return {
      student_info: studentInfo,
      current_academic_year: currentYear,
      fee_breakdown: [],
      payment_history: [],
      summary: {
        current_year: {
          total: 0,
          paid: 0,
          pending: 0,
          fine: 0,
        },
        previous_pending: 0,
        previous_fine: 0,
        grand_total_pending: 0,
        grand_total_fine: 0,
      },
    };
  }

  // 5.Here we Process each fee with installments and fines
  const feeBreakdown = [];
  let currentYearTotalFine = 0;
  let previousYearTotalFine = 0;

  for (const fee of studentFees) {
    //Here we Get installments
    const installments = await schoolAdminModel.getStudentFeeInstallments(
      fee.student_fee_id,
    );

    //Here we Get applicable fine rule
    const fineRule = await schoolAdminModel.getActiveFineRule(
      school_id,
      fee.fee_head_id,
    );

    //Here we Calculate fine for each installment
    const installmentsWithFine = installments.map((inst) => {
      const calculatedStatus = getInstallmentStatus(inst);
      const fine =
        inst.status === "pending" && calculatedStatus === "overdue"
          ? calculateFine(inst, fineRule)
          : 0;

      return {
        ...inst,
        calculated_status: calculatedStatus,
        fine_amount: fine,
        total_amount: parseFloat(inst.amount) + fine,
      };
    });

    //Here we Sum up fines for this fee
    const totalFine = installmentsWithFine.reduce(
      (sum, inst) => sum + inst.fine_amount,
      0,
    );

    //Here we Track fines by year
    if (fee.academic_year === currentYear) {
      currentYearTotalFine += totalFine;
    } else {
      previousYearTotalFine += totalFine;
    }

    feeBreakdown.push({
      student_fee_id: fee.student_fee_id,
      fee_id: fee.fee_id,
      fee_head_name: fee.fee_head_name,
      academic_year: fee.academic_year,
      class_name: fee.class_name,
      base_amount: parseFloat(fee.base_amount),
      fee_frequency: fee.fee_frequency,
      total_amount: parseFloat(fee.assigned_amount),
      paid_amount: parseFloat(fee.paid_amount),
      pending_amount: parseFloat(fee.pending_amount),
      fine_amount: totalFine,
      status: fee.status,
      assigned_on: fee.assigned_on,
      installments: installmentsWithFine,
    });
  }

  // 6.Here we Get payment history
  const paymentHistory =
    await schoolAdminModel.getStudentPaymentHistory(student_id);

  // 7.Here we Calculate summary
  const currentYearFees = feeBreakdown.filter(
    (f) => f.academic_year === currentYear,
  );
  const previousPendingFees = feeBreakdown.filter(
    (f) => f.academic_year !== currentYear && f.status !== "paid",
  );

  const summary = {
    current_year: {
      total: currentYearFees.reduce((sum, f) => sum + f.total_amount, 0),
      paid: currentYearFees.reduce((sum, f) => sum + f.paid_amount, 0),
      pending: currentYearFees.reduce((sum, f) => sum + f.pending_amount, 0),
      fine: currentYearTotalFine,
    },
    previous_pending: previousPendingFees.reduce(
      (sum, f) => sum + f.pending_amount,
      0,
    ),
    previous_fine: previousYearTotalFine,
    grand_total_pending: 0,
    grand_total_fine: 0,
  };

  summary.grand_total_pending =
    summary.current_year.pending + summary.previous_pending;
  summary.grand_total_fine = summary.current_year.fine + summary.previous_fine;

  return {
    student_info: studentInfo,
    current_academic_year: currentYear,
    fee_breakdown: feeBreakdown,
    payment_history: paymentHistory,
    summary,
  };
}

//cl version
// export async function collectFeePaymentService({
//   school_id,
//   student_id,
//   student_fee_id,
//   installment_ids,
//   payment_mode,
//   transaction_ref,
//   payment_gateway,
//   remarks,
//  // accountant_id
// }) {

//   const connection = await db.getConnection();

//   try {
//     await connection.beginTransaction();

//     // 1.here we Verify student belongs to this school
//     const [student] = await connection.query(
//       `SELECT student_id FROM students
//        WHERE student_id = ? AND school_id = ? AND deleted_at IS NULL`,
//       [student_id, school_id]
//     );

//     if (student.length === 0) {
//       throw new Error('Student not found in this school');
//     }

//     // 2.here we Get student fee details
//     const [studentFee] = await connection.query(
//       `SELECT sf.*, f.fee_id, f.fee_head_id, fh.head_name
//        FROM student_fees sf
//        JOIN fees f ON sf.fee_id = f.fee_id
//        JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
//        WHERE sf.id = ? AND sf.student_id = ? AND sf.deleted_at IS NULL`,
//       [student_fee_id, student_id]
//     );

//     if (studentFee.length === 0) {
//       throw new Error('Fee record not found');
//     }

//     const feeRecord = studentFee[0];

//     // 3.here we Get installments to be paid
//     const [installments] = await connection.query(
//       `SELECT * FROM student_fee_installments
//        WHERE id IN (?)
//        AND student_fee_id = ?
//        AND status = 'pending'
//        AND deleted_at IS NULL
//        ORDER BY installment_no`,
//       [installment_ids, student_fee_id]
//     );

//     if (installments.length === 0) {
//       throw new Error('No pending installments found');
//     }

//     if (installments.length !== installment_ids.length) {
//       throw new Error('Some installments are already paid or invalid');
//     }

//     // 4.here we Get fine rule for this fee
//     const [fineRules] = await connection.query(
//       `SELECT * FROM fine_rules
//        WHERE school_id = ?
//        AND status = 1
//        AND deleted_at IS NULL
//        AND (applicable_to = 'all_fees'
//             OR (applicable_to = 'specific_fee_head' AND fee_head_id = ?))
//        ORDER BY fine_rule_id DESC
//        LIMIT 1`,
//       [school_id, feeRecord.fee_head_id]
//     );

//     const fineRule = fineRules.length > 0 ? fineRules[0] : null;

//     // 5.here we Calculate total amount and fine
//     let totalAmount = 0;
//     let totalFine = 0;
//     const installmentDetails = [];

//     for (const inst of installments) {
//       const installmentAmount = parseFloat(inst.amount);

//       // Calculate fine if overdue
//       const fine = calculateFine(inst, fineRule);

//       totalAmount += installmentAmount;
//       totalFine += fine;

//       installmentDetails.push({
//         id: inst.id,
//         installment_no: inst.installment_no,
//         amount: installmentAmount,
//         fine: fine,
//         due_date: inst.due_date
//       });
//     }

//     const grandTotal = totalAmount + totalFine;

//     // 6.here we Insert into payments table
//     const [paymentResult] = await connection.query(
//       `INSERT INTO payments (
//         school_id,
//         student_id,
//         fee_id,
//         student_fee_installment_id,
//         amount,
//         fine_amount,
//         payment_mode,
//         status,
//         transaction_ref,
//         payment_gateway,
//         remarks,
//         paid_on
//       ) VALUES ?`,
//       [installments.map(inst => [
//         school_id,
//         student_id,
//         feeRecord.fee_id,
//         inst.id,
//         parseFloat(inst.amount),
//         calculateFine(inst, fineRule),
//         payment_mode,
//         'success',
//         transaction_ref || null,
//         payment_gateway || null,
//         remarks || null,
//         new Date()
//       ])]
//     );

//     // 7.here we Update student_fee_installments - Mark as paid
//     await connection.query(
//       `UPDATE student_fee_installments
//        SET status = 'paid',
//            paid_on = NOW(),
//            updated_at = NOW()
//        WHERE id IN (?)`,
//       [installment_ids]
//     );

//     // 8.here we Update student_fees - Update paid amount
//     const newPaidAmount = parseFloat(feeRecord.paid_amount) + totalAmount;

//     let newStatus = 'pending';
//     if (newPaidAmount >= parseFloat(feeRecord.assigned_amount)) {
//       newStatus = 'paid';
//     } else if (newPaidAmount > 0) {
//       newStatus = 'partial';
//     }

//     await connection.query(
//       `UPDATE student_fees
//        SET paid_amount = paid_amount + ?,
//            status = ?,
//            updated_at = NOW()
//        WHERE id = ?`,
//       [totalAmount, newStatus, student_fee_id]
//     );

//     await connection.commit();

//     // 9.here we Return response
//     return {
//       payment_id: paymentResult.insertId,
//       receipt_no: `RCP-${paymentResult.insertId}`,
//       student_name: student[0].name,
//       fee_head: feeRecord.head_name,
//       installments_paid: installmentDetails,
//       total_amount: totalAmount,
//       total_fine: totalFine,
//       grand_total: grandTotal,
//       payment_mode,
//       transaction_ref,
//       paid_on: new Date(),
//       accountant_id
//     };

//   } catch (error) {
//     await connection.rollback();
//     throw error;
//   } finally {
//     connection.release();
//   }
// }

//here we Get student fees (reuse student fee service logic) not using currently
// export async function getStudentFeesForAccountantService(
//   class_id,
//   section_id,
//   student_id,
//   school_id,
// ) {
//   //here we  Validate student belongs to this school
//   const student = await schoolAdminModel.getStudentFeesForAccountant(
//     class_id,
//     section_id,
//     student_id,
//     school_id,
//   );

//   if (!student) {
//     throw new Error("Student not found or does not belong to this school");
//   }

//   //here we Reuse existing student fee view logic
//   const studentInfo = await schoolAdminModel.getStudentInfo(student_id);

//   if (!studentInfo) {
//     throw new Error("Student not found");
//   }

//   const studentFees = await schoolAdminModel.getStudentFees(
//     class_id,
//     section_id,
//     student_id,
//   );

//   if (studentFees.length === 0) {
//     return {
//       student_info: studentInfo,
//       fee_breakdown: [],
//       summary: {
//         total: 0,
//         paid: 0,
//         pending: 0,
//         fine: 0,
//       },
//     };
//   }

//   //here we Process fees with installments and fines
//   const feeBreakdown = [];
//   let totalFine = 0;

//   for (const fee of studentFees) {
//     const installments = await schoolAdminModel.getStudentFeeInstallments(
//       fee.student_fee_id,
//     );
//     const fineRule = await schoolAdminModel.getActiveFineRule(
//       school_id,
//       fee.fee_head_id,
//     );

//     const installmentsWithFine = installments.map((inst) => {
//       const calculatedStatus = getInstallmentStatus(inst);
//       const fine =
//         inst.status === "pending" && calculatedStatus === "overdue"
//           ? calculateFine(inst, fineRule)
//           : 0;

//       totalFine += fine;

//       return {
//         ...inst,
//         calculated_status: calculatedStatus,
//         fine_amount: fine,
//         total_amount: parseFloat(inst.amount) + fine,
//       };
//     });

//     feeBreakdown.push({
//       student_fee_id: fee.student_fee_id,
//       fee_id: fee.fee_id,
//       fee_head_name: fee.fee_head_name,
//       academic_year: fee.academic_year,
//       class_name: fee.class_name,
//       total_amount: parseFloat(fee.assigned_amount),
//       paid_amount: parseFloat(fee.paid_amount),
//       pending_amount: parseFloat(fee.pending_amount),
//       status: fee.status,
//       installments: installmentsWithFine,
//     });
//   }

//   const summary = {
//     total: feeBreakdown.reduce((sum, f) => sum + f.total_amount, 0),
//     paid: feeBreakdown.reduce((sum, f) => sum + f.paid_amount, 0),
//     pending: feeBreakdown.reduce((sum, f) => sum + f.pending_amount, 0),
//     fine: totalFine,
//   };

//   return {
//     student_info: studentInfo,
//     fee_breakdown: feeBreakdown,
//     summary,
//   };
// }

//here we Record offline payment

//ch version
export async function collectFeePaymentService({
  school_id,
  student_id,
  installment_ids,
  payment_mode,
  transaction_ref,
  payment_gateway,
  remarks,
}) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    /* =====================================================
       1. Verify student belongs to school
    ====================================================== */
    const [students] = await connection.query(
      `SELECT student_id
       FROM students 
       WHERE student_id = ? 
       AND school_id = ? 
       AND deleted_at IS NULL`,
      [student_id, school_id],
    );

    if (students.length === 0) {
      throw new Error("Student not found in this school");
    }

    const student = students[0];

    /* =====================================================
       2. Fetch installments (SOURCE OF TRUTH)
    ====================================================== */
    const [installments] = await connection.query(
      `SELECT * 
       FROM student_fee_installments
       WHERE id IN (?)
       AND status = 'pending'
       AND deleted_at IS NULL
       ORDER BY installment_no`,
      [installment_ids],
    );

    if (installments.length === 0) {
      throw new Error("No pending installments found");
    }

    if (installments.length !== installment_ids.length) {
      throw new Error("Some installments are already paid or invalid");
    }

    /* =====================================================
       3. Derive & validate student_fee_id
    ====================================================== */
    const uniqueStudentFeeIds = [
      ...new Set(installments.map((i) => i.student_fee_id)),
    ];

    if (uniqueStudentFeeIds.length !== 1) {
      throw new Error("Installments belong to multiple fee records");
    }

    const student_fee_id = uniqueStudentFeeIds[0];

    /* =====================================================
       4. Fetch student fee master record
    ====================================================== */
    const [studentFees] = await connection.query(
      `SELECT sf.*, f.fee_id, f.fee_head_id, fh.head_name
       FROM student_fees sf
       JOIN fees f ON sf.fee_id = f.fee_id
       JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
       WHERE sf.id = ?
       AND sf.student_id = ?
       AND sf.deleted_at IS NULL`,
      [student_fee_id, student_id],
    );

    if (studentFees.length === 0) {
      throw new Error("Fee record not found");
    }

    const feeRecord = studentFees[0];

    /* =====================================================
       5. Fetch applicable fine rule
    ====================================================== */
    const [fineRules] = await connection.query(
      `SELECT *
       FROM fine_rules
       WHERE school_id = ?
       AND status = 1
       AND deleted_at IS NULL
       AND (
         applicable_to = 'all_fees'
         OR (applicable_to = 'specific_fee_head' AND fee_head_id = ?)
       )
       ORDER BY fine_rule_id DESC
       LIMIT 1`,
      [school_id, feeRecord.fee_head_id],
    );

    const fineRule = fineRules.length ? fineRules[0] : null;

    /* =====================================================
       6. Calculate amount & fine
    ====================================================== */
    let totalAmount = 0;
    let totalFine = 0;
    const installmentDetails = [];

    for (const inst of installments) {
      const amount = parseFloat(inst.amount);
      const fine = calculateFine(inst, fineRule);

      totalAmount += amount;
      totalFine += fine;

      installmentDetails.push({
        installment_id: inst.id,
        installment_no: inst.installment_no,
        amount,
        fine,
        due_date: inst.due_date,
      });
    }

    const grandTotal = totalAmount + totalFine;

    /* =====================================================
       7. Insert payments (one row per installment)
    ====================================================== */
    await connection.query(
      `INSERT INTO payments (
        school_id,
        student_id,
        fee_id,
        student_fee_installment_id,
        amount,
        fine_amount,
        payment_mode,
        status,
        transaction_ref,
        payment_gateway,
        remarks,
        paid_on
      ) VALUES ?`,
      [
        installments.map((inst) => [
          school_id,
          student_id,
          feeRecord.fee_id,
          inst.id,
          parseFloat(inst.amount),
          calculateFine(inst, fineRule),
          payment_mode,
          "success",
          transaction_ref || null,
          payment_gateway || null,
          remarks || null,
          new Date(),
        ]),
      ],
    );

    /* =====================================================
       8. Mark installments as PAID
    ====================================================== */
    await connection.query(
      `UPDATE student_fee_installments
       SET status = 'paid',
           paid_on = NOW(),
           updated_at = NOW()
       WHERE id IN (?)`,
      [installment_ids],
    );

    /* =====================================================
       9. Update student_fees summary
    ====================================================== */
    const newPaidAmount = parseFloat(feeRecord.paid_amount) + totalAmount;

    let newStatus = "pending";
    if (newPaidAmount >= parseFloat(feeRecord.assigned_amount)) {
      newStatus = "paid";
    } else if (newPaidAmount > 0) {
      newStatus = "partial";
    }

    await connection.query(
      `UPDATE student_fees
       SET paid_amount = ?,
           status = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [newPaidAmount, newStatus, student_fee_id],
    );

    await connection.commit();

    /* =====================================================
       10. Final response
    ====================================================== */
    return {
      receipt_no: `RCP-${Date.now()}`,
      student_name: student.name,
      fee_head: feeRecord.head_name,
      installments_paid: installmentDetails,
      total_amount: totalAmount,
      total_fine: totalFine,
      grand_total: grandTotal,
      payment_mode,
      paid_on: new Date(),
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function recordOfflinePaymentService(school_id, data) {
  const {
    student_id,
    student_fee_installment_id,
    amount,
    fine_amount,
    payment_mode,
    remarks,
  } = data;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // here we Get installment details
    const installment = await schoolAdminModel.getInstallmentWithFeeDetails(
      student_fee_installment_id,
      school_id,
    );

    if (!installment) {
      throw new Error("Installment not found");
    }

    // here we Check if already paid
    if (installment.status === "paid") {
      throw new Error("This installment is already paid");
    }

    // here we Validate student matches
    if (installment.student_id !== student_id) {
      throw new Error("Installment does not belong to this student");
    }

    //here we Validate amount (should match installment amount)
    const expectedAmount = parseFloat(installment.amount);
    if (parseFloat(amount) !== expectedAmount) {
      throw new Error(`Amount should be ₹${expectedAmount}`);
    }

    //here we Determine payment status
    const paymentStatus =
      payment_mode === "cash" || payment_mode === "bank_transfer"
        ? "success"
        : "pending"; //because Cheque/DD needs clearance so in current time not send success

    //here we Generate receipt number
    const receiptNumber =
      await schoolAdminModel.generateReceiptNumber(school_id);

    //here we Create payment record
    const payment_id = await schoolAdminModel.createOfflinePayment({
      school_id,
      student_id,
      fee_id: installment.fee_id,
      student_fee_installment_id,
      amount,
      fine_amount: fine_amount || 0,
      payment_mode,
      status: paymentStatus,
      remarks,
    });

    // here we do If payment successful (cash/bank_transfer), update installment
    if (paymentStatus === "success") {
      await schoolAdminModel.updateInstallmentStatusOffline(
        student_fee_installment_id,
      );
      await schoolAdminModel.updateStudentFeePaidAmountOffline(
        installment.student_fee_id,
        parseFloat(amount),
      );
    }

    await connection.commit();

    return {
      payment_id,
      receipt_number: receiptNumber,
      amount: parseFloat(amount) + parseFloat(fine_amount || 0),
      status: paymentStatus,
      message:
        paymentStatus === "success"
          ? "Payment recorded successfully"
          : "Payment recorded. Waiting for cheque clearance.",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

//here we Get receipt HTML
export async function getReceiptHTMLService(payment_id) {
  const data = await receiptModel.getPaymentReceiptData(payment_id);

  if (!data) {
    throw new Error("Payment not found");
  }

  if (data.status !== "success") {
    throw new Error("Receipt can only be generated for successful payments");
  }

  const html = generateReceiptHTML(data);

  return html;
}

//here we Get receipt data (for PDF generation later)
export async function getReceiptDataService(payment_id) {
  const data = await receiptModel.getPaymentReceiptData(payment_id);

  if (!data) {
    throw new Error("Payment not found");
  }

  return data;
}

export async function getStudentMonthlyFees(payload) {
  const { school_id, student_id, class_id, section_id, academic_year } =
    payload;

  //here we Validate student belongs to class + section
  const student = schoolAdminModel.getStudentBasicCheck(
    school_id,
    student_id,
    class_id,
    section_id,
  );

  if (!student) {
    throw new Error("Student does not belong to given class/section");
  }

  // here we Fetch month-wise installments
  const installments = await schoolAdminModel.getStudentInstallments(
    student_id,
    academic_year,
  );

  // here we do Fine calculation (read-only)
  const today = new Date();

  const monthWise = installments.map((row) => {
    let fine = 0;

    if (row.status === "pending" && new Date(row.due_date) < today) {
      const daysLate = Math.ceil(
        (today - new Date(row.due_date)) / (1000 * 60 * 60 * 24),
      );

      fine = daysLate * 10; // ₹10 per day (example rule)
    }

    return {
      month: row.month_name,
      due_date: row.due_date,
      status: row.status,
      base_amount: row.amount,
      fine_amount: fine,
      total_payable: row.amount + fine,
      paid_on: row.paid_on,
      payment_mode: row.payment_mode,
    };
  });

  return {
    student: {
      student_id,
      name: student.name,
      admission_no: student.admission_no,
    },
    academic_year,
    month_wise_fees: monthWise,
  };
}

//////////******************discontinue fee version////////////////
export async function discontinueFeeService(data) {
  const {
    student_fee_id,
    student_id,
    school_id,
    discontinued_on,
    discontinue_reason,
  } = data;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const studentFee = await schoolAdminModel.getStudentFeeById(
      student_fee_id,
      student_id,
      connection,
    );

    if (!studentFee) {
      await connection.rollback();
      return { success: false, message: "Student fee not found" };
    }

    if (studentFee.school_id !== school_id) {
      await connection.rollback();
      return { success: false, message: "Unauthorized access" };
    }

    if (studentFee.discontinued_on) {
      await connection.rollback();
      return {
        success: false,
        message: "Fee already discontinued",
      };
    }

    if (studentFee.status === "paid") {
      await connection.rollback();
      return {
        success: false,
        message: "Fully paid fee cannot be discontinued",
      };
    }

    const installments = await schoolAdminModel.getInstallmentsByStudentFeeId(
      student_fee_id,
      connection,
    );

    const installmentsToWaive = installments.filter(
      (i) =>
        (i.status === "pending" || i.status === "overdue") &&
        new Date(i.due_date) >= new Date(discontinued_on),
    );

    if (installmentsToWaive.length > 0) {
      await schoolAdminModel.waiveInstallments(
        student_fee_id,
        discontinued_on,
        connection,
      );
    }

    const newStatus = studentFee.paid_amount > 0 ? "partial" : "pending";

    await schoolAdminModel.discontinueStudentFee(
      {
        student_fee_id,
        discontinued_on,
        discontinue_reason,
        status: newStatus,
      },
      connection,
    );

    await connection.commit();

    return {
      success: true,
      message: "Fee discontinued and remaining installments waived",
      data: {
        student_fee_id,
        waived_installments: installmentsToWaive.length,
      },
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function createHomework(req) {
  const connection = await db.getConnection();
  try {
    const { class_id, section_id, subject_id, title, description, due_date } =
      req.body;
    const { teacher_id, school_id } = req.user;

    if (!class_id || !section_id || !subject_id || !title || !due_date) {
      throw new Error("Required fields missing");
    }

    const attachment = req.files?.map((f) => f.path) || [];

    await connection.beginTransaction();

    const homeworkId = await schoolAdminModel.insertHomework(
      {
        school_id,
        teacher_id,
        class_id,
        section_id,
        subject_id,
        title,
        description,
        due_date,
        attachment,
      },
      connection,
    );

    const students = await schoolAdminModel.getStudentsByClassSections(
      class_id,
      section_id,
      school_id,
      connection,
    );

    if (students.length === 0) {
      throw new Error("No students found for this class & section");
    }

    // here we prepare mapping values
    const values = students.map((s) => [homeworkId, s.student_id]);

    // here we bulk insert mapping
    await schoolAdminModel.insertHomeworkStudents(values, connection);

    await connection.commit();

    return {
      homework_id: homeworkId,
      total_students: students.length,
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function getTeacherHomeworks(req) {
  const { teacher_id } = req.query;
  const { school_id } = req.user;
  return await schoolAdminModel.getByTeacher(teacher_id, school_id);
}

export async function updateHomework(req) {
  const { homework_id } = req.query;
  if (!homework_id) throw new Error("Homework ID required");

  const attachment = req.files?.map((f) => f.path);

  return await schoolAdminModel.updateHomework(
    homework_id,
    req.body,
    attachment,
  );
}

export async function deleteHomework(req) {
  const { homework_id } = req.body;
  if (!homework_id) throw new Error("Homework ID required");

  //here we soft delete homework
  await schoolAdminModel.softDeleteHomework(homework_id);

  //here we soft delete assigned students
  await schoolAdminModel.softDeleteHomeworkStudents(homework_id);

  return true;
}

export async function submitHomework(req) {
  const { homework_id } = req.body;
  const { student_id, school_id } = req.user;

  if (!homework_id) {
    throw new Error("Homework ID required");
  }

  const mapping = await schoolAdminModel.getHomeworkStudent(
    homework_id,
    student_id,
    school_id,
  );

  if (!mapping) {
    throw new Error("Homework not assigned to this student");
  }

  if (mapping.status === "submitted" || mapping.status === 1) {
    throw new Error("Homework already submitted");
  }

  const attachments =
    req.files?.attachments?.map((f) => f.path.replace(/\\/g, "/")) || [];

  if (attachments.length === 0) {
    throw new Error("Please attach homework file");
  }

  await schoolAdminModel.submitHomework({
    homework_id,
    student_id,
    attachments,
  });

  return {
    homework_id,
    submitted_files: attachments.length,
  };
}

export async function getStudentHomeworkSubjectWiseService({
  student_id,
  school_id,
  baseUrl,
}) {
  if (!student_id) {
    throw new Error("Student ID missing");
  }

  if (!school_id) {
    throw new Error("School ID missing");
  }

  const rows = await schoolAdminModel.getStudentHomeworkSubjectWise(
    student_id,
    school_id,
  );

  return rows.map((hw) => {
    let attachment = [];
    const raw = hw.attachment;

    if (raw) {
      let paths = [];

      //here we make JSON string (same DB format)
      if (typeof raw === "string" && raw.trim().startsWith("[")) {
        try {
          paths = JSON.parse(raw);
        } catch {
          paths = [];
        }
      } else if (typeof raw === "string") {
        paths = raw.split(",");
      }

      attachment = paths.map((p) => {
        const cleanPath = p.replace(/\\/g, "/");
        return {
          type: cleanPath.toLowerCase().endsWith(".pdf") ? "pdf" : "image",
          url: `${baseUrl}/${cleanPath}`,
        };
      });
    }

    return {
      ...hw,
      attachment,
    };
  });
}

export async function deleteStudentHomeworkPermanentService({
  homework_id,
  student_id,
  school_id,
}) {
  if (!homework_id) {
    throw new Error("Homework ID required");
  }

  if (!student_id) {
    throw new Error("Student ID missing");
  }

  // here we check assignment
  const mapping = await schoolAdminModel.getHomeworkStudent(
    homework_id,
    student_id,
    school_id,
  );

  if (!mapping) {
    throw new Error("Homework not assigned to this student");
  }

  // //here we check erp rule
  // if (mapping.status === "checked") {
  //   throw new Error("Checked homework cannot be deleted");
  // }

  await schoolAdminModel.permanentDeleteStudentHomework(
    homework_id,
    student_id,
  );

  return {
    homework_id,
    student_id,
  };
}

export async function getTeacherHomeworksService({
  teacher_id,
  school_id,
  baseUrl,
}) {
  const rows = await schoolAdminModel.getTeacherHomeworks(
    teacher_id,
    school_id,
  );

  return rows.map((hw) => {
    let attachment = [];
    const raw = hw.attachment;

    if (raw) {
      let paths = [];

      //here we check JSON string (your DB case)
      if (typeof raw === "string" && raw.trim().startsWith("[")) {
        try {
          paths = JSON.parse(raw);
        } catch {
          paths = [];
        }
      } else if (typeof raw === "string") {
        paths = raw.split(",");
      }

      attachment = paths.map((p) => {
        const cleanPath = p.replace(/\\/g, "/");
        return {
          type: cleanPath.toLowerCase().endsWith(".pdf") ? "pdf" : "image",
          url: `${baseUrl}/${cleanPath}`,
        };
      });
    }

    return {
      ...hw,
      attachment,
    };
  });
}

export async function createExamTypeService({
  school_id,
  type_name,
  description,
  weightage_percentage,
  display_order,
  status,
}) {
  if (!type_name || type_name.trim() === "") {
    throw new Error("Exam type name is required");
  }

  if (weightage_percentage !== undefined) {
    if (weightage_percentage < 0 || weightage_percentage > 100) {
      throw new Error("Weightage must be between 0 and 100");
    }
  }

  const exists = await schoolAdminModel.checkExamTypeExists(
    school_id,
    type_name,
  );

  if (exists) {
    throw new Error("Exam type already exists");
  }

  return schoolAdminModel.createExamType({
    school_id,
    type_name,
    description,
    weightage_percentage,
    display_order,
    status,
  });
}

export async function getExamTypesService({ school_id }) {
  return schoolAdminModel.getExamTypesBySchool(school_id);
}

export async function updateExamTypeService({
  school_id,
  exam_type_id,
  type_name,
  description,
  weightage_percentage,
  display_order,
  status,
}) {
  if (!exam_type_id) {
    throw new Error("Exam type id is required");
  }

  const updateData = {};

  if (type_name !== undefined) {
    if (type_name.trim() === "") {
      throw new Error("Exam type name cannot be empty");
    }
    updateData.type_name = type_name;
  }

  if (description !== undefined) {
    updateData.description = description;
  }

  if (weightage_percentage !== undefined) {
    if (weightage_percentage < 0 || weightage_percentage > 100) {
      throw new Error("Weightage must be between 0 and 100");
    }
    updateData.weightage_percentage = weightage_percentage;
  }

  if (display_order !== undefined) {
    updateData.display_order = display_order;
  }

  if (status !== undefined) {
    updateData.status = status;
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error("No fields provided to update");
  }

  return schoolAdminModel.updateExamType({
    school_id,
    exam_type_id,
    updateData,
  });
}

export async function deleteExamTypeService({ exam_type_id, school_id }) {
  if (!exam_type_id) {
    throw new Error("Exam type id is required");
  }

  const existing = await schoolAdminModel.getExamTypeById(
    exam_type_id,
    school_id,
  );

  if (!existing) {
    throw new Error("Exam type not found");
  }

  return schoolAdminModel.deleteExamType(exam_type_id, school_id);
}

export async function createExamService({
  school_id,
  exam_type_id,
  exam_name,
  academic_year,
  start_date,
  end_date,
  result_date,
}) {
  if (!exam_type_id) throw new Error("Exam type is required");
  if (!exam_name || exam_name.trim() === "")
    throw new Error("Exam name is required");
  if (!academic_year) throw new Error("Academic year is required");
  if (!start_date || !end_date)
    throw new Error("Start and end date are required");

  if (new Date(start_date) > new Date(end_date)) {
    throw new Error("Start date cannot be after end date");
  }

  return schoolAdminModel.createExam({
    school_id,
    exam_type_id,
    exam_name,
    academic_year,
    start_date,
    end_date,
    result_date,
  });
}

export async function getExamsService({
  school_id,
  academic_year,
  exam_type_id,
  status,
}) {
  return schoolAdminModel.getExams({
    school_id,
    academic_year,
    exam_type_id,
    status,
  });
}

export async function updateExamService({
  school_id,
  exam_id,
  exam_name,
  start_date,
  end_date,
  result_date,
  status,
}) {
  const updateData = {};

  if (exam_name !== undefined) updateData.exam_name = exam_name;
  if (start_date !== undefined) updateData.start_date = start_date;
  if (end_date !== undefined) updateData.end_date = end_date;
  if (result_date !== undefined) updateData.result_date = result_date;
  if (status !== undefined) updateData.status = status;

  if (Object.keys(updateData).length === 0) {
    throw new Error("No fields provided to update");
  }

  return schoolAdminModel.updateExam({
    school_id,
    exam_id,
    updateData,
  });
}

export async function deleteExamService({ school_id, exam_id }) {
  return schoolAdminModel.deleteExam({
    school_id,
    exam_id,
  });
}

export async function createExamTimetableService({
  school_id,
  exam_id,
  class_id,
  section_id,
  subject_id,
  exam_date,
  start_time,
  end_time,
  room_no,
  max_marks,
  min_passing_marks,
  instructions,
}) {
  if (!exam_id || !class_id || !section_id || !subject_id) {
    throw new Error("Required fields missing");
  }

  if (!exam_date || !start_time || !end_time) {
    throw new Error("Date and time are required");
  }

  if (start_time >= end_time) {
    throw new Error("Start time must be before end time");
  }

  // ⛔ duplicate subject schedule
  const exists = await schoolAdminModel.checkTimetableExists({
    school_id,
    exam_id,
    class_id,
    section_id,
    subject_id,
  });

  if (exists) {
    throw new Error("Timetable already exists for this subject");
  }

  // ⛔ time overlap check
  const clash = await schoolAdminModel.checkTimeOverlap({
    school_id,
    exam_id,
    class_id,
    section_id,
    exam_date,
    start_time,
    end_time,
  });

  if (clash) {
    throw new Error("Exam time clashes with another subject");
  }

  return schoolAdminModel.createExamTimetable({
    school_id,
    exam_id,
    class_id,
    section_id,
    subject_id,
    exam_date,
    start_time,
    end_time,
    room_no,
    max_marks,
    min_passing_marks,
    instructions,
  });
}

export async function getExamTimetableService(filters) {
  return schoolAdminModel.getExamTimetable(filters);
}

export async function updateExamTimetableService({
  school_id,
  timetable_id,
  exam_date,
  start_time,
  end_time,
  room_no,
  max_marks,
  min_passing_marks,
  instructions,
}) {
  const updateData = {};

  if (exam_date !== undefined) updateData.exam_date = exam_date;
  if (start_time !== undefined) updateData.start_time = start_time;
  if (end_time !== undefined) updateData.end_time = end_time;
  if (room_no !== undefined) updateData.room_no = room_no;
  if (max_marks !== undefined) updateData.max_marks = max_marks;
  if (min_passing_marks !== undefined)
    updateData.min_passing_marks = min_passing_marks;
  if (instructions !== undefined) updateData.instructions = instructions;

  if (Object.keys(updateData).length === 0) {
    throw new Error("No fields to update");
  }

  return schoolAdminModel.updateExamTimetable({
    school_id,
    timetable_id,
    updateData,
  });
}

export async function deleteExamTimetableService({ school_id, timetable_id }) {
  return schoolAdminModel.deleteExamTimetable({
    school_id,
    timetable_id,
  });
}

export async function createExamMarksService({
  school_id,
  timetable_id,
  student_id,
  marks_obtained,
  is_absent = 0,
  remarks,
  entered_by,
}) {
  if (!timetable_id || !student_id) {
    throw new Error("Timetable and student are required");
  }

  if (is_absent === 0 && marks_obtained === undefined) {
    throw new Error("Marks are required if student is not absent");
  }

  if (is_absent === 1 && marks_obtained !== undefined) {
    throw new Error("Absent student cannot have marks");
  }

  const exists = await schoolAdminModel.checkExamMarkExists({
    school_id,
    timetable_id,
    student_id,
  });

  if (exists) {
    throw new Error("Marks already entered for this student");
  }

  return schoolAdminModel.createExamMarks({
    school_id,
    timetable_id,
    student_id,
    marks_obtained,
    is_absent,
    remarks,
    entered_by,
  });
}

export async function getExamMarksService(filters) {
  return schoolAdminModel.getExamMarks(filters);
}

export async function updateExamMarksService({
  school_id,
  mark_id,
  marks_obtained,
  is_absent,
  remarks,
  entered_by,
}) {
  const updateData = {};

  if (is_absent !== undefined) {
    updateData.is_absent = is_absent;
    if (is_absent === 1) updateData.marks_obtained = null;
  }

  if (marks_obtained !== undefined) {
    updateData.marks_obtained = marks_obtained;
    updateData.is_absent = 0;
  }

  if (remarks !== undefined) {
    updateData.remarks = remarks;
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error("No fields to update");
  }

  updateData.entered_by = entered_by;

  return schoolAdminModel.updateExamMarks({
    school_id,
    mark_id,
    updateData,
  });
}

export async function deleteExamMarksService({ school_id, mark_id }) {
  return schoolAdminModel.deleteExamMarks({
    school_id,
    mark_id,
  });
}

export async function getSchoolAdminProfileService(schoolId) {
  if (!schoolId) {
    throw new Error("Unauthorized access");
  }

  const profile = await schoolAdminModel.getSchoolAdminProfile(schoolId);

  if (!profile) {
    throw new Error("School Admin not found");
  }

  return profile;
}

///////////////////in-app notifications////////////////////////////

// ===================================================================
// NOTIFICATION SERVICE
// ===================================================================

/**
 * Create a new notification with targets and recipients , without push notification
 */
// export const createNotification = async ({
//   school_id,
//   sender_id,
//   title,
//   description,
//   targets,
// }) => {
//   const connection = await db.getConnection();

//   try {
//     await connection.beginTransaction();

//     // 1. Create notification
//     const notificationId = await schoolAdminModel.createNotification(
//       connection,
//       { school_id, sender_id, title, description },
//     );

//     // 2. Create targets
//     await schoolAdminModel.createNotificationTargets(connection, {
//       notification_id: notificationId,
//       school_id,
//       targets,
//     });

//     // 3. Create recipients based on targets
//     for (const target of targets) {
//       const recipientIds = await getRecipientsByTarget(connection, {
//         school_id,
//         target,
//       });

//       if (recipientIds.length > 0) {
//         await schoolAdminModel.createNotificationRecipients(connection, {
//           notification_id: notificationId,
//           school_id,
//           recipient_ids: recipientIds,
//         });
//       }
//     }

//     await connection.commit();

//     return {
//       notification_id: notificationId,
//       recipients_count: await schoolAdminModel.getRecipientsCount(
//         connection,
//         notificationId,
//       ),
//     };
//   } catch (error) {
//     await connection.rollback();
//     throw error;
//   } finally {
//     connection.release();
//   }
// };


//with push notification
export const createNotification = async ({
  school_id,
  sender_id,
  title,
  description,
  targets,
}) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Create notification
    const notificationId = await schoolAdminModel.createNotification(
      connection,
      { school_id, sender_id, title, description },
    );

    // 2. Create targets
    await schoolAdminModel.createNotificationTargets(connection, {
      notification_id: notificationId,
      school_id,
      targets,
    });

    // 3. Create recipients based on targets
    for (const target of targets) {
      const recipientIds = await getRecipientsByTarget(connection, {
        school_id,
        target,
      });

      if (recipientIds.length > 0) {
        await schoolAdminModel.createNotificationRecipients(connection, {
          notification_id: notificationId,
          school_id,
          recipient_ids: recipientIds,
        });
      }
    }

    await connection.commit();

    // 4. PUSH NOTIFICATION BHEJO (transaction ke baad)
    // Transaction commit hone ke baad push bhejenge taaki DB rollback ho to push na jaye
    try {
      await sendPushNotifications(school_id, notificationId, title, description, targets);
    } catch (pushError) {
      console.error('Push notification error:', pushError);
      // Push fail ho to bhi notification create ho gayi hai, so don't throw error
    }

    return {
      notification_id: notificationId,
      recipients_count: await schoolAdminModel.getRecipientsCount(
        connection,
        notificationId,
      ),
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Get recipients based on target type
 */
export const getRecipientsByTarget = async (
  connection,
  { school_id, target },
) => {
  const { target_type, target_user_id, class_id, section_id, role } = target;

  switch (target_type) {
    case "individual":
      return await schoolAdminModel.getIndividualRecipients(connection, {
        school_id,
        user_id: target_user_id,
      });

    case "class_section":
      return await schoolAdminModel.getClassSectionRecipients(connection, {
        school_id,
        class_id,
        section_id,
      });

    case "class":
      return await schoolAdminModel.getClassRecipients(connection, {
        school_id,
        class_id,
      });

    case "role_based":
      return await schoolAdminModel.getRoleBasedRecipients(connection, {
        school_id,
        role,
      });

    case "school_wide":
      return await schoolAdminModel.getSchoolWideRecipients(connection, {
        school_id,
      });

    default:
      return [];
  }
};


/**
 * Get notifications for logged-in user with pagination
 */
export const getMyNotifications = async ({ recipient_id, school_id, page, limit, is_read }) => {
  const offset = (page - 1) * limit;

  const notifications = await schoolAdminModel.getMyNotifications({
    recipient_id,
    school_id,
    limit,
    offset,
    is_read
  });

  const totalCount = await schoolAdminModel.getMyNotificationsCount({
    recipient_id,
    school_id,
    is_read
  });

  const unreadCount = await schoolAdminModel.getUnreadCount({
    recipient_id,
    school_id
  });

  return {
    unread_count: unreadCount,
    notifications,
    pagination: {
      current_page: page,
      per_page: limit,
      total_items: totalCount,
      total_pages: Math.ceil(totalCount / limit)
    }
  };
};


/**
 * Get unread notification count for user
 */
export const getUnreadCount = async ({ recipient_id, school_id }) => {
  return await schoolAdminModel.getUnreadCount({ recipient_id, school_id });
};

/**
 * Get single notification by ID for user
 */
export const getNotificationById = async ({
  notification_id,
  recipient_id,
  school_id,
}) => {
  return await schoolAdminModel.getNotificationById({
    notification_id,
    recipient_id,
    school_id,
  });
};

/**
 * Mark notification as read
 */
export const markAsRead = async ({ notification_id, recipient_id }) => {
  const result = await schoolAdminModel.markAsRead({
    notification_id,
    recipient_id,
  });

  return result.affectedRows > 0;
};

/**
 * Mark all notifications as read for user
 */
export const markAllAsRead = async ({ recipient_id, school_id }) => {
  return await schoolAdminModel.markAllAsRead({ recipient_id, school_id });
};

/**
 * Update notification (only if sender)
 */
export const updateNotification = async ({
  notification_id,
  school_id,
  sender_id,
  title,
  description,
  status,
}) => {
  // Check if user is the sender
  const notification = await schoolAdminModel.getNotificationBySender({
    notification_id,
    school_id,
    sender_id,
  });

  if (!notification) {
    return null;
  }

  const updateData = {};
  if (title !== undefined) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (status !== undefined) updateData.status = status;

  if (Object.keys(updateData).length === 0) {
    return notification;
  }

  const result = await schoolAdminModel.updateNotification({
    notification_id,
    updateData,
  });

  return result.affectedRows > 0;
};

/**
 * Soft delete notification(s) (only if sender)
 */
export const deleteNotification = async ({ notification_ids, is_all, school_id, sender_id }) => {
  if (is_all === 1) {
    // Delete all notifications by sender
    const result = await schoolAdminModel.deleteAllNotificationsBySender({
      school_id,
      sender_id
    });
    return { deletedCount: result.affectedRows };
  } else {
    // Delete specific notifications by IDs
    let deletedCount = 0;
    
    for (const notification_id of notification_ids) {
      // Check if user is the sender
      const notification = await schoolAdminModel.getNotificationBySender({
        notification_id,
        school_id,
        sender_id
      });

      if (notification) {
        const result = await schoolAdminModel.deleteNotification({ notification_id });
        if (result.affectedRows > 0) {
          deletedCount++;
        }
      }
    }

    return { deletedCount };
  }
};

/**
 * Get recipients of a notification (admin view)
 */
export const getNotificationRecipients = async ({
  notification_id,
  school_id,
  page,
  limit,
  is_read,
}) => {
  const offset = (page - 1) * limit;

  const recipients = await schoolAdminModel.getNotificationRecipients({
    notification_id,
    school_id,
    limit,
    offset,
    is_read,
  });

  const totalCount = await schoolAdminModel.getNotificationRecipientsCount({
    notification_id,
    school_id,
    is_read,
  });

  return {
    recipients,
    pagination: {
      current_page: page,
      per_page: limit,
      total_items: totalCount,
      total_pages: Math.ceil(totalCount / limit),
    },
  };
};

/**
 * Get sent notifications by sender
 */
export const getSentNotifications = async ({
  sender_id,
  school_id,
  page,
  limit,
}) => {
  const offset = (page - 1) * limit;

  const notifications = await schoolAdminModel.getSentNotifications({
    sender_id,
    school_id,
    limit,
    offset,
  });

  const totalCount = await schoolAdminModel.getSentNotificationsCount({
    sender_id,
    school_id,
  });

  // Add recipients count for each notification
  for (const notification of notifications) {
    notification.recipients_count = await schoolAdminModel.getRecipientsCount(
      null,
      notification.notification_id,
    );
    notification.read_count = await schoolAdminModel.getReadCount(
      null,
      notification.notification_id,
    );
  }

  return {
    notifications,
    pagination: {
      current_page: page,
      per_page: limit,
      total_items: totalCount,
      total_pages: Math.ceil(totalCount / limit),
    },
  };
};


////////////////////////push-notification/////////////////////////////
// services/schoolAdminService.js

// 1. Save Device Token
export async function saveDeviceToken(user_id, device_token, device_type) {
  return await schoolAdminModel.saveDeviceToken(user_id, device_token, device_type);
}

// 2. Subscribe User to Topics
export async function subscribeUserToTopics(user_id) {
  // Get user details
  const user = await schoolAdminModel.getUserById(user_id);
  if (!user) {
    throw new Error('User not found');
  }

  const topics = [
    `school_${user.school_id}`,
    `school_${user.school_id}_role_${user.role}`
  ];

  // If student, add class/section topics
  if (user.role === 'student') {
    const student = await schoolAdminModel.getStudentByUserId(user_id);
    if (student && student.class_id && student.section_id) {
      topics.push(`school_${user.school_id}_class_${student.class_id}`);
      topics.push(`school_${user.school_id}_class_${student.class_id}_section_${student.section_id}`);
    }
  }

  // Subscribe to topics
  await pushNotificationService.subscribeToTopics(user_id, topics);

  return topics;
}

// // 3. Create Notification with Push
// export async function createNotificationWithPush(school_id, sender_id, title, description, targets) {
//   // Insert notification
//   const notification_id = await schoolAdminModel.createNotificationWithPush(school_id, sender_id, title, description);

//   // Insert targets
//   for (const target of targets) {
//     await schoolAdminModel.createNotificationTarget(
//       school_id,
//       notification_id,
//       target.target_type,
//       target.target_user_id || null,
//       target.class_id || null,
//       target.section_id || null,
//       target.role || null
//     );
//   }

//   // Get recipients based on targets
//   const recipients = await getRecipientsByTargets(school_id, targets);

//   // Insert recipients
//   for (const recipient_id of recipients) {
//     await schoolAdminModel.createNotificationRecipient(school_id, notification_id, recipient_id);
//   }

//   // Send push notifications
//   await sendPushNotifications(school_id, notification_id, title, description, targets);

//   return notification_id;
// }

// Helper: Get recipients by targets
async function getRecipientsByTargets(school_id, targets) {
  const recipientSet = new Set();

  for (const target of targets) {
    let users = [];

    if (target.target_type === 'individual') {
      users = [target.target_user_id];
    } else if (target.target_type === 'class_section') {
      users = await schoolAdminModel.getUsersByClassSection(school_id, target.class_id, target.section_id);
    } else if (target.target_type === 'class') {
      users = await schoolAdminModel.getUsersByClass(school_id, target.class_id);
    } else if (target.target_type === 'role_based') {
      users = await schoolAdminModel.getUsersByRole(school_id, target.role);
    } else if (target.target_type === 'school_wide') {
      users = await schoolAdminModel.getUsersBySchool(school_id);
    }

    users.forEach(user_id => recipientSet.add(user_id));
  }

  return Array.from(recipientSet);
}

// Helper: Send push notifications
async function sendPushNotifications(school_id, notification_id, title, description, targets) {
  const notification = { notification_id, title, description };

  for (const target of targets) {
    if (target.target_type === 'individual') {
      // Token-based
      await pushNotificationService.sendToUser(target.target_user_id, notification);
    } else if (target.target_type === 'class_section') {
      // Topic-based
      const topic = `school_${school_id}_class_${target.class_id}_section_${target.section_id}`;
      await pushNotificationService.sendToTopic(topic, notification);
    } else if (target.target_type === 'class') {
      const topic = `school_${school_id}_class_${target.class_id}`;
      await pushNotificationService.sendToTopic(topic, notification);
    } else if (target.target_type === 'role_based') {
      const topic = `school_${school_id}_role_${target.role}`;
      await pushNotificationService.sendToTopic(topic, notification);
    } else if (target.target_type === 'school_wide') {
      const topic = `school_${school_id}`;
      await pushNotificationService.sendToTopic(topic, notification);
    }
  }
}

//////////////////////role-permissions////////////////////////////////////////////
// Get all permissions grouped by section
export async function getAllPermissions() {
    const permissions = await schoolAdminModel.getAllPermissions();

    const grouped = permissions.reduce((acc, perm) => {
        if (!acc[perm.section]) {
            acc[perm.section] = [];
        }
        acc[perm.section].push({
            permission_id: perm.permission_id,
            key: perm.key,
            description: perm.description
        });
        return acc;
    }, {});

    return grouped;
}

// Get permissions assigned to a specific role
export async function getRolePermissions(role, school_id) {
    const permissions = await schoolAdminModel.getRolePermissions(role, school_id);
    return permissions;
}

// Assign multiple permissions to a role
export async function assignRolePermissions(role, permissionIds, school_id) {
    const validPermissions = await schoolAdminModel.validatePermissionIds(permissionIds);

    if (validPermissions.length !== permissionIds.length) {
        throw new Error('Some permission IDs are invalid');
    }

    // Delete existing permissions for this role and school
    await schoolAdminModel.deleteAllRolePermissions(role, school_id);

    // Insert new permissions
    const result = await schoolAdminModel.insertRolePermissions(role, permissionIds, school_id);

    return {
        role: role,
        assigned_count: result.affectedRows,
        permission_ids: permissionIds
    };
}

// Remove single or multiple permissions from a role
export async function removeRolePermissions(role, permissionIds, school_id) {
    const result = await schoolAdminModel.deleteSpecificRolePermissions(role, permissionIds, school_id);
    return result;
}