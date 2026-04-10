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
import { getFullUrl } from "../../utils/baseurl.js";
import { clearPermissionCache } from "../../middlewares/permission.middleware.js";
import dayjs from "dayjs";
import { getCurrentAcademicYear} from "../../utils/academicYear.utils.js";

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
      employee_id,
      gender,
      dob,
      employment_type,
      designation,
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
      employee_id,
      gender,
      dob,
      employment_type,
      designation,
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
        employee_id,
        gender,
        dob,
        employment_type,
        designation,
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
    gender,
    dob,
    mobile_number,
    father_name,
    mother_name,
    address,
    religion,
    passed_out,
    transfer,
    blood_group,
    category,
    aadhar_number,
    father_occupation,
    father_mobile,
    mother_occupation,
    mother_mobile,
    guardian_name,
    emergency_contact_number,
    city,
    state,
    pincode,
  } = data;

  const requiredFields = {
    name,
    user_email,
    password,
    school_id,
    section_id,
    class_id,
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

  //from frontend old way we take academic_year
  //let { selected_fee_heads, academic_year } = data;

  //new way from utils we take academic_year
   let { selected_fee_heads } = data;
   const { year_name: academic_year } = await getCurrentAcademicYear(school_id);
  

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

    // Fetch school_code and increment admission_seq atomically
    await connection.query(
      `UPDATE schools SET admission_seq = admission_seq + 1 WHERE school_id = ?`,
      [school_id],
    );

    const [[school]] = await connection.query(
      `SELECT school_code, admission_seq FROM schools WHERE school_id = ? FOR UPDATE`,
      [school_id],
    );

    const year = new Date().getFullYear();
    const seq = String(school.admission_seq).padStart(4, "0");
    const newAdmissionNo = `${school.school_code}-${year}-${seq}`;
    // e.g. DPS-2025-0001

    const {
      name,
      user_email,
      password,
      section_id,
      class_id,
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
    // console.log("Parsed fee heads:", selected_fee_heads);
    // console.log(data);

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
        admission_no: newAdmissionNo,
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
        academic_year,
        passed_out,
        transfer,
        blood_group,
        category,
        aadhar_number,
        father_occupation,
        father_mobile,
        mother_occupation,
        mother_mobile,
        guardian_name,
        emergency_contact_number,
        city,
        state,
        pincode,
      },
      connection,
    );

    // here we Assign fees
    for (const fee_head_id of selected_fee_heads) {
      console.log("fee_head_id:", fee_head_id);
      //here we get fee structure
      const fee = await getFeeByClassAndFeeHead(
        school_id,
        class_id,
        fee_head_id,
        academic_year,
        connection,
      );
      console.log("fee:", fee);

      if (!fee) continue;

      const studentFee = await assignFeeToSingleStudent(
        student_id,
        fee.fee_id,
        academic_year,
        class_id,
        school_id,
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

    const [studentData] = await connection.query(
      `SELECT s.*, u.name, u.user_email
   FROM students s
   JOIN users u ON s.user_id = u.user_id
   WHERE s.student_id = ?`,
      [student_id],
    );

    return {
      student: studentData[0],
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
  const {
    school_id,
    page = 1,
    limit = 10,
    class_id,
    section_id,
    search,
  } = data;

  if (!school_id || isNaN(school_id)) {
    throw new Error("Valid school_id is required");
  }

  const offset = (page - 1) * limit;
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const result = await schoolAdminModel.getStudentsList({
    school_id,
    class_id,
    section_id,
    search,
    limit: Number(limit),
    offset,
  });

  const totalCount = await schoolAdminModel.getTotalStudentsCount(
    school_id,
    class_id,
    section_id,
    search,
  );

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

//write api work in server
export async function createSectionService(school_id, data) {
  const { class_id, section_name, capacity, sections } = data;

  if (!class_id) {
    throw new Error("Class is required");
  }

  // MULTIPLE CREATE MODE
  if (Array.isArray(sections)) {
    if (sections.length === 0) {
      throw new Error("Sections array cannot be empty");
    }

    for (const sec of sections) {
      if (!sec.section_name) {
        throw new Error("Section name is required");
      }

      const parsedCapacity = Number(sec.capacity);
      if (isNaN(parsedCapacity) || parsedCapacity <= 0) {
        throw new Error("Capacity must be a valid positive number");
      }

      sec.capacity = parsedCapacity;
    }

    return await schoolAdminModel.bulkCreateSections(
      school_id,
      class_id,
      sections,
    );
  }

  // SINGLE CREATE MODE
  if (!section_name) {
    throw new Error("Section name is required");
  }

  if (capacity === undefined || capacity === null) {
    throw new Error("Capacity is required");
  }

  const parsedCapacity = Number(capacity);

  if (isNaN(parsedCapacity) || parsedCapacity <= 0) {
    throw new Error("Capacity must be a valid positive number");
  }

  return await schoolAdminModel.createSingleSection(
    school_id,
    class_id,
    section_name,
    parsedCapacity,
  );
}

//write api work in server
export async function updateSectionService(school_id, section_id, data) {
  const { sections } = data;

  //here we do BULK UPDATE
  if (Array.isArray(sections)) {
    if (sections.length === 0) {
      throw new Error("Sections array cannot be empty");
    }

    const updates = [];
    for (const sec of sections) {
      if (!sec.section_id)
        throw new Error("section_id is required for bulk update");

      const updateData = {};
      if (sec.section_name !== undefined)
        updateData.section_name = sec.section_name;
      if (sec.capacity !== undefined) {
        const parsedCapacity = Number(sec.capacity);
        if (isNaN(parsedCapacity) || parsedCapacity <= 0) {
          throw new Error("Capacity must be a valid positive number");
        }
        updateData.capacity = parsedCapacity;
      }
      if (sec.status !== undefined) updateData.status = sec.status;

      if (Object.keys(updateData).length === 0) {
        throw new Error(
          `No valid fields provided for section_id ${sec.section_id}`,
        );
      }

      updates.push({ section_id: sec.section_id, updateData });
    }

    return await schoolAdminModel.bulkUpdateSections(school_id, updates);
  }

  // SINGLE UPDATE
  const updateData = {};
  if (data.section_name !== undefined)
    updateData.section_name = data.section_name;
  if (data.capacity !== undefined) {
    const parsedCapacity = Number(data.capacity);
    if (isNaN(parsedCapacity) || parsedCapacity <= 0) {
      throw new Error("Capacity must be a valid positive number");
    }
    updateData.capacity = parsedCapacity;
  }
  if (data.status !== undefined) updateData.status = data.status;

  if (Object.keys(updateData).length === 0) {
    throw new Error("No valid fields provided for update");
  }

  if (!section_id) {
    throw new Error("section_id is required for single update");
  }

  return await schoolAdminModel.updateSection(
    school_id,
    section_id,
    updateData,
  );
}

export async function getAllSectionsService(school_id, class_id) {
  return await schoolAdminModel.getAllSections(school_id, class_id);
}

export async function deleteSectionService(section_id, school_id) {
  await schoolAdminModel.deleteSection(section_id, school_id);
  return true;
}

export async function createSubjectService(
  school_id,
  subject_name,
  assessment_model,
) {
  try {
    // trim to avoid "Math" vs "Math "
    // const cleanedSubjectName = subject_name.trim();

    const existingSubject = await schoolAdminModel.getSubjectByName(
      school_id,
      subject_name,
      assessment_model,
    );

    if (existingSubject) {
      throw new Error("Subject already exists");
    }

    return await schoolAdminModel.createSubject(
      school_id,
      subject_name,
      assessment_model,
    );
  } catch (error) {
    throw error;
  }
}

export async function updateSubjectService(
  subject_id,
  subject_name,
  assessment_model,
  school_id,
) {
  await schoolAdminModel.updateSubject(
    subject_id,
    subject_name,
    school_id,
    assessment_model,
  );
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
  const result = await schoolAdminModel.getStudentById(student_id, school_id);

  // if (!result.length) return null;
  if (!result) return null; // ✔ correct check

  //const row = result[0]; for new removed this
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const {
    student_photo,
    father_photo,
    mother_photo,
    aadhar_card,
    ...safeData
    // } = row; also this for new
  } = result;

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
      connection,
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
      "academic_year",
      "passed_out",
      "transfer",
      "blood_group",
      "category",
      "aadhar_number",
      "father_occupation",
      "father_mobile",
      "mother_occupation",
      "mother_mobile",
      "guardian_name",
      "emergency_contact_number",
      "city",
      "state",
      "pincode",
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
      connection,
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
      "employee_id",
      "gender",
      "dob",
      "employment_type",
      "designation",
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

export async function updateAccountantService(accountant_id, data, school_id) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const oldPhotos = await schoolAdminModel.getAccountantPhotosById(
      accountant_id,
      school_id,
      connection,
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
  start_due_date,
  end_due_date,
  start_month = 4,
) {
  const start_day = new Date(start_due_date).getDate();
  const end_day = new Date(end_due_date).getDate();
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
        start_due_date: `${year}-${String(month).padStart(2, "0")}-${String(start_day).padStart(2, "0")}`,
        end_due_date: `${year}-${String(month).padStart(2, "0")}-${String(end_day).padStart(2, "0")}`,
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

        start_due_date: `${year}-${String(quarter.month).padStart(2, "0")}-${String(start_day).padStart(2, "0")}`,
        end_due_date: `${year}-${String(quarter.month).padStart(2, "0")}-${String(end_day).padStart(2, "0")}`,
      });
    });
  } else if (fee_frequency === "half_yearly") {
    // 2 half-yearly installments
    installments.push(
      {
        installment_no: 1,
        amount: base_amount,
        start_due_date: `${currentYear}-04-${String(start_day).padStart(2, "0")}`,
        end_due_date: `${currentYear}-04-${String(end_day).padStart(2, "0")}`,
      },
      {
        installment_no: 2,
        amount: base_amount,
        start_due_date: `${currentYear}-10-${String(start_day).padStart(2, "0")}`,
        end_due_date: `${currentYear}-10-${String(end_day).padStart(2, "0")}`,
      },
    );
  } else if (fee_frequency === "one_time") {
    // 1 installment
    installments.push({
      installment_no: 1,
      amount: base_amount,
      start_due_date: start_due_date,
      end_due_date: end_due_date,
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
    start_due_date,
    end_due_date,
    status,
  } = data;

  const connection = await db.getConnection();

  if (!start_due_date || !end_due_date) {
    throw new Error("start_due_date and end_due_date are required");
  }

  if (new Date(start_due_date) >= new Date(end_due_date)) {
    throw new Error("start_due_date must be before end_due_date");
  }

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
      start_due_date,
      end_due_date,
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
  const endDueDate = new Date(installment.end_due_date);

  // Not overdue - check against end_due_date
  if (today <= endDueDate) {
    return 0;
  }

  // Calculate overdue days from end_due_date
  const totalDays = Math.floor((today - endDueDate) / (1000 * 60 * 60 * 24));
  const chargeableDays = Math.max(
    0,
    totalDays - (fineRule.grace_period_days || 0),
  );

  // Within grace period
  if (chargeableDays === 0) {
    return 0;
  }

  let fine = 0;

  // Calculate based on fine type
  if (fineRule.fine_type === "per_day") {
    fine = chargeableDays * fineRule.fine_amount;
  } else if (fineRule.fine_type === "flat_monthly") {
    const months = Math.ceil(chargeableDays / 30);
    fine = months * fineRule.fine_amount;
  } else if (fineRule.fine_type === "percentage") {
    fine = (installment.amount * fineRule.fine_amount) / 100;
    // For percentage, multiply by number of months overdue
    const months = Math.ceil(chargeableDays / 30);
    fine = fine * months;
  }

  // Apply cap if exists
  if (fineRule.max_fine_cap && fine > fineRule.max_fine_cap) {
    fine = fineRule.max_fine_cap;
  }

  return Math.round(fine * 100) / 100; // Round to 2 decimals
}

//Here we Calculate status of installment
export function getInstallmentStatus(installment) {
  if (installment.status === "paid") {
    return "paid";
  }

  if (installment.status === "waived") {
    return "waived";
  }

  const today = new Date();
  const endDueDate = new Date(installment.end_due_date); // ✅ Changed

  if (today > endDueDate) {
    return "overdue";
  }

  return "pending";
}

//***************************Student view fee services here**********************************************

//commented for new flow academic year we use from utils everywhere where academic_year used
// //Here we Get current academic year
// function getCurrentAcademicYear() {
//   const now = new Date();
//   const year = now.getFullYear();
//   const month = now.getMonth() + 1;

//   if (month < 4) {
//     return `${year - 1}-${year.toString().slice(-2)}`;
//   }
//   return `${year}-${(year + 1).toString().slice(-2)}`;
// }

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
  //console.log(getCurrentAcademicYear);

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

  //4. Transport fees
  const studentTransportFees = await schoolAdminModel.getStudentTransportFees(
    student_id,
    currentYear,
  );

  let transportCurrentYearPending = 0;
  let transportPreviousPending = 0;
  let transportCurrentYearPaid = 0;
  let transportCurrentYearTotal = 0;
  const transportFeeBreakdown = [];

  // 5.Here we Process each fee with installments and fines
  const feeBreakdown = [];
  let currentYearTotalFine = 0;
  let previousYearTotalFine = 0;

   // 7. Payment history — normal + transport combined
  const normalPaymentHistory =
    await schoolAdminModel.getStudentPaymentHistory(student_id);
  const transportPaymentHistory =
    await schoolAdminModel.getStudentTransportPaymentHistory(student_id);

  const paymentHistory = [...normalPaymentHistory, ...transportPaymentHistory]
    .sort((a, b) => new Date(b.paid_on) - new Date(a.paid_on))
    .slice(0, 10);

  //commented for fixing fine calculation
  // for (const fee of studentFees) {
  //   //Here we Get installments
  //   const installments = await schoolAdminModel.getStudentFeeInstallments(
  //     fee.student_fee_id,
  //   );
  //   const connection = await db.getConnection();
  //   //Here we Get applicable fine rule
  //   const fineRule = await schoolAdminModel.getActiveFineRule(
  //     connection,
  //     school_id,
  //     fee.fee_head_id,
  //   );
  //   connection.release();
  //   //Here we Calculate fine for each installment
  //   const installmentsWithFine = installments.map((inst) => {
  //     const calculatedStatus = getInstallmentStatus(inst);
  //     const fine =
  //       inst.status === "pending" && calculatedStatus === "overdue"
  //         ? calculateFine(inst, fineRule)
  //         : 0;

  //     return {
  //       ...inst,
  //       calculated_status: calculatedStatus,
  //       fine_amount: fine,
  //       total_amount: parseFloat(inst.amount) + fine,
  //     };
  //   });

  //   //Here we Sum up fines for this fee
  //   const totalFine = installmentsWithFine.reduce(
  //     (sum, inst) => sum + inst.fine_amount,
  //     0,
  //   );

  //   //Here we Track fines by year
  //   if (fee.academic_year === currentYear) {
  //     currentYearTotalFine += totalFine;
  //   } else {
  //     previousYearTotalFine += totalFine;
  //   }

  //   // Calculate actual pending (excludes waived installments)
  //   const actualPending = installmentsWithFine
  //     .filter(
  //       (inst) =>
  //         inst.status === "pending" || inst.calculated_status === "overdue",
  //     )
  //     .reduce((sum, inst) => sum + parseFloat(inst.amount), 0);

  //   feeBreakdown.push({
  //     student_fee_id: fee.student_fee_id,
  //     fee_id: fee.fee_id,
  //     fee_head_name: fee.fee_head_name,
  //     academic_year: fee.academic_year,
  //     class_name: fee.class_name,
  //     base_amount: parseFloat(fee.base_amount),
  //     fee_frequency: fee.fee_frequency,
  //     total_amount: parseFloat(fee.assigned_amount),
  //     paid_amount: parseFloat(fee.paid_amount),
  //     pending_amount: actualPending, //  Correct pending
  //     fine_amount: totalFine,
  //     status: fee.status,
  //     assigned_on: fee.assigned_on,
  //     installments: installmentsWithFine,
  //   });
  // } 

  //new fine calculation based
  for (const fee of studentFees) {
  //Here we Get installments
  const installments = await schoolAdminModel.getStudentFeeInstallments(
    fee.student_fee_id,
  );
  const connection = await db.getConnection();
  //Here we Get applicable fine rule
  const fineRule = await schoolAdminModel.getActiveFineRule(
    connection,
    school_id,
    fee.fee_head_id,
  );
  connection.release();
  
  //Here we Calculate fine for each installment
  const installmentsWithFine = installments.map((inst) => {
    const calculatedStatus = getInstallmentStatus(inst);
    
    let fine = 0;
    
    // ✅ Paid installments - get fine from payment table
    if (inst.status === "paid") {
      // Find payment for this installment from payment history
      const payment = paymentHistory.find(
        p => p.student_fee_installment_id === inst.id
      );
      fine = payment ? parseFloat(payment.fine_amount || 0) : 0;
    } 
    // ✅ Pending overdue - calculate fine
    else if (inst.status === "pending" && calculatedStatus === "overdue") {
      fine = calculateFine(inst, fineRule);
    }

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

  // ✅ Calculate actual pending (excludes waived)
  const actualPending = installmentsWithFine
    .filter(inst => inst.status === 'pending' || inst.calculated_status === 'overdue')
    .reduce((sum, inst) => sum + parseFloat(inst.amount), 0);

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
    pending_amount: actualPending,  // ✅ Correct pending
    fine_amount: totalFine,
    status: fee.status,
    assigned_on: fee.assigned_on,
    installments: installmentsWithFine,
  });
}

  // 6. Transport fees breakdown
  for (const tf of studentTransportFees) {
    const installments = await schoolAdminModel.getStudentTransportInstallments(
      tf.student_transport_fee_id,
    );

    const installmentsWithStatus = installments.map((inst) => {
      const calculatedStatus = getInstallmentStatus(inst);
      return {
        ...inst,
        calculated_status: calculatedStatus,
        fine_amount: 0,
        total_amount: parseFloat(inst.amount),
      };
    });

    if (tf.academic_year === currentYear) {
      transportCurrentYearTotal += parseFloat(tf.assigned_amount);
      transportCurrentYearPaid += parseFloat(tf.paid_amount);
      transportCurrentYearPending += parseFloat(tf.pending_amount);
    } else {
      if (tf.status !== "paid") {
        transportPreviousPending += parseFloat(tf.pending_amount);
      }
    }

    transportFeeBreakdown.push({
      student_transport_fee_id: tf.student_transport_fee_id,
      transport_fee_id: tf.transport_fee_id,
      fee_head_name: tf.fee_head_name,
      route_name: tf.route_name,
      stop_name: tf.stop_name,
      distance_km: tf.distance_km,
      academic_year: tf.academic_year,
      base_amount: parseFloat(tf.base_amount),
      fee_frequency: tf.fee_frequency,
      total_amount: parseFloat(tf.assigned_amount),
      paid_amount: parseFloat(tf.paid_amount),
      pending_amount: parseFloat(tf.pending_amount),
      fine_amount: 0,
      status: tf.status,
      assigned_on: tf.assigned_on,
      discontinued_on: tf.discontinued_on,
      installments: installmentsWithStatus,
    });
  }

  // // 6.Here we Get payment history
  // const paymentHistory =
  //   await schoolAdminModel.getStudentPaymentHistory(student_id);

  // // 7.Here we Calculate summary
  // const currentYearFees = feeBreakdown.filter(
  //   (f) => f.academic_year === currentYear,
  // );
  // const previousPendingFees = feeBreakdown.filter(
  //   (f) => f.academic_year !== currentYear && f.status !== "paid",
  // );

  // // 7. Payment history — normal + transport combined // upar add kiya hai fine rule ke liye
  // const normalPaymentHistory =
  //   await schoolAdminModel.getStudentPaymentHistory(student_id);
  // const transportPaymentHistory =
  //   await schoolAdminModel.getStudentTransportPaymentHistory(student_id);

  // const paymentHistory = [...normalPaymentHistory, ...transportPaymentHistory]
  //   .sort((a, b) => new Date(b.paid_on) - new Date(a.paid_on))
  //   .slice(0, 10);

  // 8. Summary
  const currentYearFees = feeBreakdown.filter(
    (f) => f.academic_year === currentYear,
  );
  const previousPendingFees = feeBreakdown.filter(
    (f) => f.academic_year !== currentYear && f.status !== "paid",
  );

  const summary = {
    current_year: {
      total:
        currentYearFees.reduce((sum, f) => sum + f.total_amount, 0) +
        transportCurrentYearTotal,
      paid:
        currentYearFees.reduce((sum, f) => sum + f.paid_amount, 0) +
        transportCurrentYearPaid,
      pending:
        currentYearFees.reduce((sum, f) => sum + f.pending_amount, 0) +
        transportCurrentYearPending,
      fine: currentYearTotalFine, // transport pe fine nahi abhi
    },
    previous_pending:
      previousPendingFees.reduce((sum, f) => sum + f.pending_amount, 0) +
      transportPreviousPending,
    previous_fine: previousYearTotalFine,
    grand_total_pending: 0,
    grand_total_fine: 0,
  };

  summary.grand_total_pending =
    summary.current_year.pending + summary.previous_pending;
  summary.grand_total_fine = summary.current_year.fine + summary.previous_fine;

  // const summary = {
  //   current_year: {
  //     total: currentYearFees.reduce((sum, f) => sum + f.total_amount, 0),
  //     paid: currentYearFees.reduce((sum, f) => sum + f.paid_amount, 0),
  //     pending: currentYearFees.reduce((sum, f) => sum + f.pending_amount, 0),
  //     fine: currentYearTotalFine,
  //   },
  //   previous_pending: previousPendingFees.reduce(
  //     (sum, f) => sum + f.pending_amount,
  //     0,
  //   ),
  //   previous_fine: previousYearTotalFine,
  //   grand_total_pending: 0,
  //   grand_total_fine: 0,
  // };

  // summary.grand_total_pending =
  //   summary.current_year.pending + summary.previous_pending;
  // summary.grand_total_fine = summary.current_year.fine + summary.previous_fine;

  return {
    student_info: studentInfo,
    current_academic_year: currentYear,
    fee_breakdown: feeBreakdown,
    transport_fee_breakdown: transportFeeBreakdown,
    payment_history: paymentHistory,
    summary,
  };
}

//old without transport
// export async function collectFeePaymentService({
//   school_id,
//   student_id,
//   installment_ids,
//   payment_mode,
//   transaction_ref,
//   payment_gateway,
//   remarks,
// }) {
//   const connection = await db.getConnection();

//   try {
//     await connection.beginTransaction();

//     /* =====================================================
//        1. Verify student belongs to school
//     ====================================================== */
//     const student = await schoolAdminModel.verifyStudent(
//       connection,
//       student_id,
//       school_id,
//     );

//     if (!student) {
//       throw new Error("Student not found in this school");
//     }

//         // ✅ 1.5 Get complete student details (NEW)
//     const studentInfo = await schoolAdminModel.getStudentInfo(student_id, school_id);

//     // ✅ 1.6 Get school details (NEW)
//     const schoolInfo = await schoolAdminModel.getSchoolInfo(school_id);

//     /* =====================================================
//        2. Fetch installments - SOURCE OF TRUTH
//     ====================================================== */
//     const installments = await schoolAdminModel.getPendingInstallments(
//       connection,
//       installment_ids,
//     );

//     if (installments.length === 0) {
//       throw new Error("No pending installments found");
//     }

//     if (installments.length !== installment_ids.length) {
//       throw new Error("Some installments are already paid or invalid");
//     }

//     /* =====================================================
//        3. Derive & validate student_fee_id
//     ====================================================== */
//     const uniqueStudentFeeIds = [
//       ...new Set(installments.map((i) => i.student_fee_id)),
//     ];

//     if (uniqueStudentFeeIds.length !== 1) {
//       throw new Error("Installments belong to multiple fee records");
//     }

//     const student_fee_id = uniqueStudentFeeIds[0];

//     /* =====================================================
//        4. Fetch student fee master record
//     ====================================================== */
//     const feeRecord = await schoolAdminModel.getStudentFeeRecord(
//       connection,
//       student_fee_id,
//       student_id,
//     );

//     if (!feeRecord) {
//       throw new Error("Fee record not found");
//     }

//     /* =====================================================
//        5. Fetch applicable fine rule
//     ====================================================== */
//     const fineRule = await schoolAdminModel.getActiveFineRule(
//       connection,
//       school_id,
//       feeRecord.fee_head_id,
//     );

//     /* =====================================================
//        6. Calculate amount & fine per installment
//     ====================================================== */
//     let totalAmount = 0;
//     let totalFine = 0;
//     const installmentDetails = [];

//     for (const inst of installments) {
//       const amount = parseFloat(inst.amount);
//       const fine = calculateFine(inst, fineRule);

//       totalAmount += amount;
//       totalFine += fine;

//       installmentDetails.push({
//         installment_id: inst.id,
//         installment_no: inst.installment_no,
//         amount,
//         fine,
//         start_due_date: inst.start_due_date,
//         end_due_date: inst.end_due_date,
//       });
//     }

//     const grandTotal = totalAmount + totalFine;

//     /* =====================================================
//        7. Insert into payments table
//     ====================================================== */
//     await schoolAdminModel.insertPayments(connection, installments, {
//       school_id,
//       student_id,
//       feeRecord,
//       fineRule,
//       payment_mode,
//       transaction_ref,
//       payment_gateway,
//       remarks,
//     });

//     /* =====================================================
//        8. Mark installments as paid
//     ====================================================== */
//     await schoolAdminModel.markInstallmentsPaid(connection, installment_ids);

//     /* =====================================================
//        9. Update student_fees summary
//     ====================================================== */
//     const newPaidAmount = parseFloat(feeRecord.paid_amount) + totalAmount;

//     let newStatus = "pending";
//     if (newPaidAmount >= parseFloat(feeRecord.assigned_amount)) {
//       newStatus = "paid";
//     } else if (newPaidAmount > 0) {
//       newStatus = "partial";
//     }

//     await schoolAdminModel.updateStudentFeeSummary(
//       connection,
//       student_fee_id,
//       newPaidAmount,
//       newStatus,
//     );

//     await connection.commit();

//      /* =====================================================
//        10. Return response - ENHANCED (NEW)
//     ====================================================== */
//     return {
//       payment_id: paymentResult.insertId,  // ✅ Payment ID
//       receipt_no: `RCP/${new Date().getFullYear()}/${String(paymentResult.insertId).padStart(6, '0')}`,

//       // ✅ Student details (NEW)
//       student_name: studentInfo.name,
//       admission_no: studentInfo.admission_no,
//       class_name: studentInfo.class_name,
//       section_name: studentInfo.section_name,

//       // Fee details
//       fee_head_name: feeRecord.head_name,
//       academic_year: feeRecord.academic_year,

//       // Payment details
//       installments_paid: installmentDetails,
//       amount: totalAmount,
//       fine_amount: totalFine,
//       total_amount: grandTotal,
//       payment_mode,
//       payment_gateway,
//       transaction_ref,
//       status: 'success',
//       paid_on: new Date(),
//       remarks,

//       // ✅ School details (NEW)
//       school_name: schoolInfo.school_name,
//       school_address: schoolInfo.address,
//       school_phone: schoolInfo.phone,
//       school_email: schoolInfo.email
//     };

//     /* =====================================================
//        10. Return response
//     ====================================================== */
//     // return {
//     //   receipt_no: `RCP-${Date.now()}`,
//     //   fee_head: feeRecord.head_name,
//     //   installments_paid: installmentDetails,
//     //   total_amount: totalAmount,
//     //   total_fine: totalFine,
//     //   grand_total: grandTotal,
//     //   payment_mode,
//     //   paid_on: new Date(),
//     // };
//   } catch (error) {
//     await connection.rollback();
//     throw error;
//   } finally {
//     connection.release();
//   }
// }

//new with transport
export async function collectFeePaymentService({
  school_id,
  student_id,
  installment_ids,
  transport_installment_ids,
  payment_mode,
  transaction_ref,
  payment_gateway,
  remarks,
}) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    let feeRecord = null;
    let transportFeeRecord = null;

    /* =====================================================
       1. Verify student
    ====================================================== */
    const student = await schoolAdminModel.verifyStudent(
      connection,
      student_id,
      school_id,
    );
    if (!student) throw new Error("Student not found in this school");

    const studentInfo = await schoolAdminModel.getStudentInfo(
      student_id,
      school_id,
    );
    const schoolInfo = await schoolAdminModel.getSchoolInfo(school_id);

    let totalAmount = 0;
    let totalFine = 0;
    const allInstallmentDetails = [];
    let paymentResult = null;

    /* =====================================================
       2. Normal Fee Flow — existing untouched
    ====================================================== */
    if (installment_ids && installment_ids.length > 0) {
      const installments = await schoolAdminModel.getPendingInstallments(
        connection,
        installment_ids,
      );

      if (installments.length === 0)
        throw new Error("No pending installments found");
      if (installments.length !== installment_ids.length)
        throw new Error("Some installments are already paid or invalid");

      const uniqueStudentFeeIds = [
        ...new Set(installments.map((i) => i.student_fee_id)),
      ];
      if (uniqueStudentFeeIds.length !== 1)
        throw new Error("Installments belong to multiple fee records");

      const student_fee_id = uniqueStudentFeeIds[0];

      const feeRecord = await schoolAdminModel.getStudentFeeRecord(
        connection,
        student_fee_id,
        student_id,
      );
      if (!feeRecord) throw new Error("Fee record not found");

      const fineRule = await schoolAdminModel.getActiveFineRule(
        connection,
        school_id,
        feeRecord.fee_head_id,
      );

      let normalTotal = 0;
      let normalFine = 0;

      for (const inst of installments) {
        const amount = parseFloat(inst.amount);
        const fine = calculateFine(inst, fineRule);
        normalTotal += amount;
        normalFine += fine;
        allInstallmentDetails.push({
          installment_id: inst.id,
          installment_no: inst.installment_no,
          type: "normal",
          amount,
          fine,
          start_due_date: inst.start_due_date,
          end_due_date: inst.end_due_date,
        });
      }

      totalAmount += normalTotal;
      totalFine += normalFine;

      paymentResult = await schoolAdminModel.insertPayments(
        connection,
        installments,
        {
          school_id,
          student_id,
          feeRecord,
          fineRule,
          payment_mode,
          transaction_ref,
          payment_gateway,
          remarks,
        },
      );

      await schoolAdminModel.markInstallmentsPaid(connection, installment_ids);

      const newPaidAmount = parseFloat(feeRecord.paid_amount) + normalTotal;
      const newStatus =
        newPaidAmount >= parseFloat(feeRecord.assigned_amount)
          ? "paid"
          : newPaidAmount > 0
            ? "partial"
            : "pending";

      await schoolAdminModel.updateStudentFeeSummary(
        connection,
        student_fee_id,
        newPaidAmount,
        newStatus,
      );
    }

    /* =====================================================
       3. Transport Fee Flow — naya
    ====================================================== */
    if (transport_installment_ids && transport_installment_ids.length > 0) {
      const transportInstallments =
        await schoolAdminModel.getPendingTransportInstallments(
          connection,
          transport_installment_ids,
        );

      if (transportInstallments.length === 0)
        throw new Error("No pending transport installments found");
      if (transportInstallments.length !== transport_installment_ids.length)
        throw new Error(
          "Some transport installments are already paid or invalid",
        );

      const uniqueTransportFeeIds = [
        ...new Set(
          transportInstallments.map((i) => i.student_transport_fee_id),
        ),
      ];
      if (uniqueTransportFeeIds.length !== 1)
        throw new Error(
          "Transport installments belong to multiple fee records",
        );

      const student_transport_fee_id = uniqueTransportFeeIds[0];

      const transportFeeRecord =
        await schoolAdminModel.getStudentTransportFeeRecord(
          connection,
          student_transport_fee_id,
          student_id,
        );
      if (!transportFeeRecord)
        throw new Error("Transport fee record not found");

      let transportTotal = 0;

      for (const inst of transportInstallments) {
        const amount = parseFloat(inst.amount);
        transportTotal += amount;
        allInstallmentDetails.push({
          installment_id: inst.student_transport_installment_id,
          installment_no: inst.installment_no,
          type: "transport",
          amount,
          fine: 0,
          start_due_date: inst.start_due_date,
          end_due_date: inst.end_due_date,
        });
      }

      totalAmount += transportTotal;

      paymentResult = await schoolAdminModel.insertTransportPayment(
        connection,
        transportInstallments,
        {
          school_id,
          student_id,
          transportFeeRecord,
          payment_mode,
          transaction_ref,
          payment_gateway,
          remarks,
        },
      );

      await schoolAdminModel.markTransportInstallmentsPaid(
        connection,
        transport_installment_ids,
      );

      const newPaidAmount =
        parseFloat(transportFeeRecord.paid_amount) + transportTotal;
      const newStatus =
        newPaidAmount >= parseFloat(transportFeeRecord.assigned_amount)
          ? "paid"
          : newPaidAmount > 0
            ? "partial"
            : "pending";

      await schoolAdminModel.updateStudentTransportFeeSummary(
        connection,
        student_transport_fee_id,
        newPaidAmount,
        newStatus,
      );
    }

    /* =====================================================
       4. Validation — kuch toh hona chahiye
    ====================================================== */
    if (
      (!installment_ids || installment_ids.length === 0) &&
      (!transport_installment_ids || transport_installment_ids.length === 0)
    ) {
      throw new Error("At least one installment is required");
    }

    await connection.commit();

    /* =====================================================
       5. Return response
    ====================================================== */
    const grandTotal = totalAmount + totalFine;

    return {
      receipt_no: `RCP/${new Date().getFullYear()}/${String(paymentResult.insertId).padStart(6, "0")}`,
      student_name: studentInfo.name,
      admission_no: studentInfo.admission_no,
      class_name: studentInfo.class_name,
      section_name: studentInfo.section_name,
      academic_year:
        feeRecord?.academic_year || transportFeeRecord?.academic_year || null,
      installments_paid: allInstallmentDetails,
      amount: totalAmount,
      fine_amount: totalFine,
      total_amount: grandTotal,
      payment_mode,
      payment_gateway,
      transaction_ref,
      status: "success",
      paid_on: new Date(),
      remarks,
      school_name: schoolInfo.school_name,
      school_address: schoolInfo.address,
      school_phone: schoolInfo.phone,
      school_email: schoolInfo.email,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getStudentMonthlyFees(payload) {
  const { school_id, student_id, class_id, section_id, academic_year } =
    payload;

  // Validate student belongs to class + section
  const student = await schoolAdminModel.getStudentBasicCheck(
    // ✅ Added await
    school_id,
    student_id,
    class_id,
    section_id,
  );

  if (!student) {
    throw new Error("Student does not belong to given class/section");
  }

  // Fetch month-wise installments
  const installments = await schoolAdminModel.getStudentInstallments(
    student_id,
    academic_year,
  );

  // Get school's fine rule (proper way)
  const connection = await db.getConnection();
  const fineRule = await schoolAdminModel.getActiveFineRule(
    connection,
    school_id,
    null, // General fine rule for all fees
  );
  connection.release();

  // Fine calculation with proper logic
  const today = new Date();

  const monthWise = installments.map((row) => {
    let fine = 0;
    let calculatedStatus = row.status;

    // Check if overdue based on end_due_date
    if (row.status === "pending" && new Date(row.end_due_date) < today) {
      // ✅ Changed
      calculatedStatus = "overdue";

      // Use proper calculateFine function instead of hardcoded logic
      fine = calculateFine(row, fineRule); // ✅ Changed
    }

    return {
      month: row.month_name,
      start_due_date: row.start_due_date, // ✅ Added
      end_due_date: row.end_due_date, // ✅ Changed from due_date
      status: calculatedStatus, // ✅ Shows 'overdue' if late
      base_amount: parseFloat(row.amount), // ✅ Ensure number
      fine_amount: fine,
      total_payable: parseFloat(row.amount) + fine,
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

// export async function getPaymentByIdService(payment_id, school_id) {
//   try {
//     // Fetch complete payment details with all joins
//     const payment = await paymentModel.findPaymentWithDetails(
//       payment_id,
//       school_id
//     );

//     if (!payment) {
//       throw new Error('Payment not found');
//     }

//     // Format response for receipt generation
//     return {
//       payment_id: payment.payment_id,
//       receipt_no: `RCP/${new Date(payment.paid_on).getFullYear()}/${String(payment.payment_id).padStart(6, '0')}`,

//       // Student details
//       student_name: payment.student_name,
//       admission_no: payment.admission_no,
//       class_name: payment.class_name,
//       section_name: payment.section_name,

//       // Fee details
//       fee_head_name: payment.fee_head_name,
//       academic_year: payment.academic_year,

//       // Payment details
//       amount: parseFloat(payment.amount),
//       fine_amount: parseFloat(payment.fine_amount || 0),
//       total_amount: parseFloat(payment.amount) + parseFloat(payment.fine_amount || 0),
//       payment_mode: payment.payment_mode,
//       transaction_ref: payment.transaction_ref,
//       payment_gateway: payment.payment_gateway,
//       paid_on: payment.paid_on,
//       status: payment.status,
//       remarks: payment.remarks,

//       // Installment details (if any)
//       installment_no: payment.installment_no,
//       start_due_date: payment.start_due_date,
//       end_due_date: payment.end_due_date,

//       // School details
//       school_name: payment.school_name,
//       school_address: payment.school_address,
//       school_phone: payment.school_phone,
//       school_email: payment.school_email
//     };

//   } catch (error) {
//     console.error('Get Payment By ID Service Error:', error);
//     throw error;
//   }
// }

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
        new Date(i.end_due_date) >= new Date(discontinued_on),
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
  exam_name,
  weightage_percentage,
  academic_year,
  start_date,
  end_date,
  result_date,
}) {
  if (!exam_name || exam_name.trim() === "")
    throw new Error("Exam name is required");
  if (!academic_year) throw new Error("Academic year is required");
  if (!start_date || !end_date)
    throw new Error("Start and end date are required");

  if (new Date(start_date) > new Date(end_date)) {
    throw new Error("Start date cannot be after end date");
  }

  if (weightage_percentage !== null && weightage_percentage !== undefined) {
    if (weightage_percentage < 0 || weightage_percentage > 100) {
      throw new Error("Weightage must be between 0 and 100");
    }
  }

  //for Normalize academic year we use this  — '2026-2027' → '2026-27'
  const normalizedYear = academic_year.replace(
    /^(\d{4})-(\d{4})$/,
    (_, y1, y2) => `${y1}-${y2.slice(2)}`,
  );

  return schoolAdminModel.createExam({
    school_id,
    exam_name,
    weightage_percentage,
    academic_year: normalizedYear,
    start_date,
    end_date,
    result_date,
  });
}

export async function getExamsService({ school_id, academic_year, status }) {
  return schoolAdminModel.getExams({
    school_id,
    academic_year,
    status,
  });
}

export async function updateExamService({
  school_id,
  exam_id,
  exam_name,
  weightage_percentage,
  start_date,
  end_date,
  result_date,
  status,
}) {
  const updateData = {};

  if (exam_name !== undefined) updateData.exam_name = exam_name;
  if (weightage_percentage !== undefined) {
    if (
      weightage_percentage !== null &&
      (weightage_percentage < 0 || weightage_percentage > 100)
    ) {
      throw new Error("Weightage must be between 0 and 100");
    }
    updateData.weightage_percentage = weightage_percentage;
  }
  if (start_date !== undefined) updateData.start_date = start_date;
  if (end_date !== undefined) updateData.end_date = end_date;
  if (result_date !== undefined) updateData.result_date = result_date;
  if (status !== undefined) updateData.status = status;

  if (Object.keys(updateData).length === 0) {
    throw new Error("No fields provided to update");
  }

  // Date validation
  if (start_date && end_date) {
    if (new Date(start_date) > new Date(end_date)) {
      throw new Error("Start date cannot be after end date");
    }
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

  // duplicate subject schedule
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

  //  time overlap check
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
    // Pehle count lo — connection release se pehle
const count = await schoolAdminModel.getRecipientsCount(
  connection,
  notificationId
);

    // 4. PUSH NOTIFICATION BHEJO (transaction ke baad)
    // Transaction commit hone ke baad push bhejenge taaki DB rollback ho to push na jaye
    try {
      await sendPushNotifications(
        school_id,
        notificationId,
        title,
        description,
        targets,
      );
    } catch (pushError) {
      console.error("Push notification error:", pushError);
      // Push fail ho to bhi notification create ho gayi hai, so don't throw error
    }

    return {
  notification_id: notificationId,
  recipients_count: count,
};
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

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
export const getMyNotifications = async ({
  recipient_id,
  school_id,
  page,
  limit,
  is_read,
}) => {
  const offset = (page - 1) * limit;

  const notifications = await schoolAdminModel.getMyNotifications({
    recipient_id,
    school_id,
    limit,
    offset,
    is_read,
  });

  const totalCount = await schoolAdminModel.getMyNotificationsCount({
    recipient_id,
    school_id,
    is_read,
  });

  const unreadCount = await schoolAdminModel.getUnreadCount({
    recipient_id,
    school_id,
  });

  return {
    unread_count: unreadCount,
    notifications,
    pagination: {
      current_page: page,
      per_page: limit,
      total_items: totalCount,
      total_pages: Math.ceil(totalCount / limit),
    },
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
export const deleteNotification = async ({
  notification_ids,
  is_all,
  school_id,
  sender_id,
}) => {
  if (is_all === 1) {
    // Delete all notifications by sender
    const result = await schoolAdminModel.deleteAllNotificationsBySender({
      school_id,
      sender_id,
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
        sender_id,
      });

      if (notification) {
        const result = await schoolAdminModel.deleteNotification({
          notification_id,
        });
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
  return await schoolAdminModel.saveDeviceToken(
    user_id,
    device_token,
    device_type,
  );
}

// 2. Subscribe User to Topics
export async function subscribeUserToTopics(user_id) {
  // Get user details
  const user = await schoolAdminModel.getUserById(user_id);
  if (!user) {
    throw new Error("User not found");
  }

  const topics = [
    `school_${user.school_id}`,
    `school_${user.school_id}_role_${user.role}`,
  ];

  // If student, add class/section topics
  if (user.role === "student") {
    const student = await schoolAdminModel.getStudentByUserId(user_id);
    if (student && student.class_id && student.section_id) {
      topics.push(`school_${user.school_id}_class_${student.class_id}`);
      topics.push(
        `school_${user.school_id}_class_${student.class_id}_section_${student.section_id}`,
      );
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

    if (target.target_type === "individual") {
      users = [target.target_user_id];
    } else if (target.target_type === "class_section") {
      users = await schoolAdminModel.getUsersByClassSection(
        school_id,
        target.class_id,
        target.section_id,
      );
    } else if (target.target_type === "class") {
      users = await schoolAdminModel.getUsersByClass(
        school_id,
        target.class_id,
      );
    } else if (target.target_type === "role_based") {
      users = await schoolAdminModel.getUsersByRole(school_id, target.role);
    } else if (target.target_type === "school_wide") {
      users = await schoolAdminModel.getUsersBySchool(school_id);
    }

    users.forEach((user_id) => recipientSet.add(user_id));
  }

  return Array.from(recipientSet);
}

// Helper: Send push notifications
async function sendPushNotifications(
  school_id,
  notification_id,
  title,
  description,
  targets,
) {
  const notification = { notification_id, title, description };

  for (const target of targets) {
    if (target.target_type === "individual") {
      // Token-based
      await pushNotificationService.sendToUser(
        target.target_user_id,
        notification,
      );
    } else if (target.target_type === "class_section") {
      // Topic-based
      const topic = `school_${school_id}_class_${target.class_id}_section_${target.section_id}`;
      await pushNotificationService.sendToTopic(topic, notification);
    } else if (target.target_type === "class") {
      const topic = `school_${school_id}_class_${target.class_id}`;
      await pushNotificationService.sendToTopic(topic, notification);
    } else if (target.target_type === "role_based") {
      const topic = `school_${school_id}_role_${target.role}`;
      await pushNotificationService.sendToTopic(topic, notification);
    } else if (target.target_type === "school_wide") {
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
      description: perm.description,
    });
    return acc;
  }, {});

  return grouped;
}

// Get permissions assigned to a specific role
export async function getRolePermissions(role, school_id) {
  const permissions = await schoolAdminModel.getRolePermissions(
    role,
    school_id,
  );
  return permissions;
}

// Assign multiple permissions to a role
export async function assignRolePermissions(role, permissionIds, school_id) {
  const validPermissions =
    await schoolAdminModel.validatePermissionIds(permissionIds);

  if (validPermissions.length !== permissionIds.length) {
    throw new Error("Some permission IDs are invalid");
  }

  // Sirf INSERT karo with IGNORE (duplicates skip ho jayenge)
  const result = await schoolAdminModel.insertRolePermissions(
    role,
    permissionIds,
    school_id,
  );

  return {
    role: role,
    assigned_count: result.affectedRows,
    permission_ids: permissionIds,
  };
}

// Remove single or multiple permissions from a role
export async function removeRolePermissions(role, permissionIds, school_id) {
  const result = await schoolAdminModel.deleteSpecificRolePermissions(
    role,
    permissionIds,
    school_id,
  );
  return result;
}

///////////////////user_permissions/////////////////////////////////
// Get users by role for dropdown
export async function getUsersByRole(role, school_id) {
  const users = await schoolAdminModel.getUsersByRole(role, school_id);
  return users;
}

// Get user permissions with role default + overrides
export async function getUserPermissions(user_id, school_id) {
  // Step 1: User ki role fetch karo
  const user = await schoolAdminModel.getUserById(user_id, school_id);
  if (!user) {
    throw new Error("User not found");
  }

  // Step 2: Role level permissions fetch karo
  const rolePermissions = await schoolAdminModel.getRolePermissions(
    user.role,
    school_id,
  );

  // Step 3: User level overrides fetch karo
  const userOverrides = await schoolAdminModel.getUserOverrides(
    user_id,
    school_id,
  );

  // Step 4: Override map banao — key: permission_id, value: is_allowed
  const overrideMap = {};
  userOverrides.forEach((o) => {
    overrideMap[o.permission_id] = o.is_allowed;
  });

  // Step 5: Saari permissions fetch karo
  const allPermissions = await schoolAdminModel.getAllPermissions();

  // Step 6: Har permission ka state decide karo
  const grouped = allPermissions.reduce((acc, perm) => {
    if (!acc[perm.section]) {
      acc[perm.section] = [];
    }

    let state = "default"; // role se inherit
    if (overrideMap.hasOwnProperty(perm.permission_id)) {
      state = overrideMap[perm.permission_id] === 1 ? "allowed" : "denied";
    }

    const isRoleDefault = rolePermissions.some(
      (rp) => rp.permission_id === perm.permission_id,
    );

    acc[perm.section].push({
      permission_id: perm.permission_id,
      key: perm.key,
      description: perm.description,
      role_default: isRoleDefault, // role mein hai ya nahi
      state: state, // "allowed", "denied", "default"
    });

    return acc;
  }, {});

  return {
    user_id: user.user_id,
    name: user.name,
    role: user.role,
    permissions: grouped,
  };
}

// Save user permission overrides
export async function saveUserPermissions(user_id, permissions, school_id) {
  // permissions array aisa hoga:
  // [{ permission_id: 1, state: "allowed" }, { permission_id: 2, state: "denied" }, { permission_id: 3, state: "default" }]

  // Step 1: Pehle is user ki saari overrides delete karo
  await schoolAdminModel.deleteUserOverrides(user_id, school_id);

  // Step 2: Sirf non-default permissions insert karo
  const overrides = permissions.filter((p) => p.state !== "default");

  if (overrides.length > 0) {
    await schoolAdminModel.insertUserOverrides(user_id, school_id, overrides);
  }

  clearPermissionCache(); // ← yahan add karo

  return {
    user_id,
    saved_overrides: overrides.length,
  };
}

///////////////////////////homework///////////////////////////////////////
export async function createHomework(req) {
  const connection = await db.getConnection();

  try {
    const { class_id, section_id, subject_id, description, due_date } =
      req.body;
    const { school_id, role, teacher_id, user_id } = req.user;

    // 🔹 Required fields
    if (!class_id || !section_id || !subject_id || !description || !due_date) {
      throw new Error("Required fields missing");
    }

    // 🔹 Due date past check
    const today = new Date().toISOString().split("T")[0];
    if (due_date < today) {
      throw new Error("Due date cannot be in the past");
    }

    // 🔹 Role based teacher id
    const finalTeacherId = role === "teacher" ? teacher_id : null;

    // 🔹 Single PDF — optional
    const attachment = req.file ? req.file.path.replace(/\\/g, "/") : null;

    await connection.beginTransaction();

    const homeworkId = await schoolAdminModel.insertHomework(
      {
        school_id,
        teacher_id: finalTeacherId,
        class_id,
        section_id,
        subject_id,
        title: null, // title nahi denge
        description,
        attachment,
        due_date,
        created_by: user_id,
        created_by_role: role,
      },
      connection,
    );

    const students = await schoolAdminModel.getStudentsByClassSections(
      class_id,
      section_id,
      school_id,
      connection,
    );

    if (!students.length) {
      throw new Error("No students found for this class & section");
    }

    const values = students.map((s) => [homeworkId, s.student_id]);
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

export async function getHomeworksService({
  school_id,
  role,
  teacher_id,
  baseUrl,
}) {
  const rows = await schoolAdminModel.getHomeworks(school_id, role, teacher_id);

  return rows.map((hw) => ({
    homework_id: hw.homework_id,
    description: hw.description,
    due_date: hw.due_date,
    created_at: hw.created_at,
    created_by_role: hw.created_by_role,
    class_name: hw.class_name,
    section_name: hw.section_name,
    subject_name: hw.subject_name,
    total_students: hw.total_students,
    submitted_count: hw.submitted_count,
    pending_count: hw.pending_count,
    late_count: hw.late_count,

    // Teacher PDF — optional
    attachment: hw.attachment
      ? { type: "pdf", url: `${baseUrl}/${hw.attachment}` }
      : null,
  }));
}

export async function getHomeworkByIdService({
  homework_id,
  school_id,
  role,
  teacher_id,
  baseUrl,
}) {
  const homework = await schoolAdminModel.getHomeworkDetail(
    homework_id,
    school_id,
  );

  if (!homework) {
    throw new Error("Homework not found");
  }

  // 🔹 Teacher sirf apna homework dekh sake
  if (role === "teacher" && homework.teacher_id !== teacher_id) {
    throw new Error("Access denied");
  }

  const students =
    await schoolAdminModel.getHomeworkStudentSubmissions(homework_id);

  const studentList = students.map((s) => ({
    student_id: s.student_id,
    student_name: s.student_name,
    roll_no: s.roll_no,
    status: s.status,
    submitted_at: s.submitted_at,

    // Student ki submitted PDF — optional
    submitted_file: s.submission_file
      ? { type: "pdf", url: `${baseUrl}/${s.submission_file}` }
      : null,
  }));

  const summary = {
    total: studentList.length,
    submitted: studentList.filter((s) => s.status === "submitted").length,
    checked: studentList.filter((s) => s.status === "checked").length,
    assigned: studentList.filter((s) => s.status === "assigned").length,
    late: studentList.filter((s) => s.status === "late").length,
  };

  return {
    homework_id: homework.homework_id,
    description: homework.description,
    due_date: homework.due_date,
    created_at: homework.created_at,
    created_by_role: homework.created_by_role,
    class_name: homework.class_name,
    section_name: homework.section_name,
    subject_name: homework.subject_name,

    // Teacher PDF — optional
    attachment: homework.attachment
      ? { type: "pdf", url: `${baseUrl}/${homework.attachment}` }
      : null,

    summary,
    students: studentList,
  };
}

////////////////////////////Co-scholastic api with marksheet generation api//////////////////////////////////////

export async function createCoScholasticGradeService({
  school_id,
  student_id,
  subject_id,
  term,
  grade,
  academic_year,
}) {
  // Validations
  if (!student_id || !subject_id || !term || !grade || !academic_year) {
    throw new Error("All fields are required");
  }

  // Validate term
  if (!["term1", "term2"].includes(term)) {
    throw new Error("Invalid term. Must be 'term1' or 'term2'");
  }

  // Validate grade
  const validGrades = ["A1", "A2", "B1", "B2", "C1", "C2", "D", "F"];
  if (!validGrades.includes(grade)) {
    throw new Error("Invalid grade. Must be A1, A2, B1, B2, C1, C2, D or F");
  }

  // Check if subject is co-scholastic
  const subject = await schoolAdminModel.getSubjectById(subject_id);
  if (!subject || subject.assessment_model !== "co_scholastic") {
    throw new Error("Subject must be co-scholastic type");
  }

  // Check if grade already exists
  const exists = await schoolAdminModel.checkCoScholasticGradeExists({
    student_id,
    subject_id,
    term,
    academic_year,
  });

  if (exists) {
    throw new Error("Grade already exists for this student, subject, and term");
  }

  return schoolAdminModel.createCoScholasticGrade({
    school_id,
    student_id,
    subject_id,
    term,
    grade,
    academic_year,
  });
}

export async function getCoScholasticGradesService(filters) {
  return schoolAdminModel.getCoScholasticGrades(filters);
}

export async function updateCoScholasticGradeService({
  school_id,
  grade_id,
  grade,
  term,
}) {
  const updateData = {};

  if (grade !== undefined) {
    const validGrades = ["A1", "A2", "B1", "B2", "C1", "C2", "D"];
    if (!validGrades.includes(grade)) {
      throw new Error("Invalid grade");
    }
    updateData.grade = grade;
  }

  if (term !== undefined) {
    if (!["term1", "term2"].includes(term)) {
      throw new Error("Invalid term");
    }
    updateData.term = term;
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error("No fields to update");
  }

  return schoolAdminModel.updateCoScholasticGrade({
    school_id,
    co_scholastic_grades_id: grade_id,
    updateData,
  });
}

export async function deleteCoScholasticGradeService({ school_id, grade_id }) {
  return schoolAdminModel.deleteCoScholasticGrade({
    school_id,
    co_scholastic_grades_id: grade_id,
    grade_id,
  });
}

// ===============================================
// MARKSHEET GENERATION
// ===============================================

//old
// export async function generateMarksheetService({
//   school_id,
//   student_id,
//   academic_year,
// }) {
//   // Get student info
//   const student = await schoolAdminModel.getStudentInfo(student_id, school_id);
//   if (!student) {
//     throw new Error("Student not found");
//   }

//   // Get scholastic marks (all subjects, all exams)
//   const scholasticMarks = await schoolAdminModel.getScholasticMarks({
//     school_id,
//     student_id,
//     class_id: student.class_id,
//     section_id: student.section_id,
//     academic_year,
//   });

//   // Get co-scholastic grades
//   const coScholasticGrades = await schoolAdminModel.getCoScholasticGrades({
//     school_id,
//     student_id,
//     academic_year,
//   });

//   // Get attendance
//   const attendance = await schoolAdminModel.getStudentAttendance({
//     school_id,
//     student_id,
//     academic_year,
//   });

//   // Process scholastic data
//   const scholastic = processScholasticData(scholasticMarks);

//   // Process co-scholastic data
//   const coScholastic = processCoScholasticData(coScholasticGrades);

//   // Calculate CGPA
//   const cgpa = calculateCGPA(scholastic.final);

//   return {
//     student_info: {
//       student_id: student.student_id,
//       name: student.name,
//       admission_no: student.admission_no,
//       roll_no: student.roll_no,
//       class_name: student.class_name,
//       section_name: student.section_name,
//       father_name: student.father_name,
//       mother_name: student.mother_name,
//       dob: student.dob,
//       address: student.address,
//     },
//     attendance: {
//       total_working_days: attendance.total_working_days || 0,
//       total_attendance: attendance.total_attendance || 0,
//     },
//     scholastic,
//     co_scholastic: coScholastic,
//     cgpa: cgpa.grade,
//     overall_percentage: cgpa.percentage,
//   };
// }

//old helpers
// ===============================================
// HELPER FUNCTIONS
// ===============================================

// function processScholasticData(marks) {
//   const subjects = {};

//   // Group by subject
//   marks.forEach((mark) => {
//     if (!subjects[mark.subject_name]) {
//       subjects[mark.subject_name] = {
//         subject_id: mark.subject_id,
//         subject_name: mark.subject_name,
//         term1: { fa1: 0, fa2: 0, sa1: 0, total: 0, max_marks: 0 },
//         term2: { fa3: 0, fa4: 0, sa2: 0, total: 0, max_marks: 0 },
//         final: { marks: 0, max_marks: 0, percentage: 0, grade: '', grade_point: 0 },
//       };
//     }

//     const subject = subjects[mark.subject_name];
//     const examName = mark.exam_name.toUpperCase();
//     const term = mark.term;

//     if (term === 'term1') {
//       if (examName.includes('FA-1') || examName.includes('FA1')) {
//         subject.term1.fa1 = mark.marks_obtained || 0;
//       } else if (examName.includes('FA-2') || examName.includes('FA2')) {
//         subject.term1.fa2 = mark.marks_obtained || 0;
//       } else if (examName.includes('SA-1') || examName.includes('SA1')) {
//         subject.term1.sa1 = mark.marks_obtained || 0;
//       }
//       subject.term1.max_marks = 100;
//       subject.term1.total = subject.term1.fa1 + subject.term1.fa2 + subject.term1.sa1;
//     } else if (term === 'term2') {
//       if (examName.includes('FA-3') || examName.includes('FA3')) {
//         subject.term2.fa3 = mark.marks_obtained || 0;
//       } else if (examName.includes('FA-4') || examName.includes('FA4')) {
//         subject.term2.fa4 = mark.marks_obtained || 0;
//       } else if (examName.includes('SA-2') || examName.includes('SA2')) {
//         subject.term2.sa2 = mark.marks_obtained || 0;
//       }
//       subject.term2.max_marks = 100;
//       subject.term2.total = subject.term2.fa3 + subject.term2.fa4 + subject.term2.sa2;
//     }
//   });

//   // Calculate final marks, percentage, and grade
//   Object.values(subjects).forEach((subject) => {
//     subject.final.marks = subject.term1.total + subject.term2.total;
//     subject.final.max_marks = 200;
//     subject.final.percentage = parseFloat(
//       ((subject.final.marks / subject.final.max_marks) * 100).toFixed(2)
//     );
//     subject.final.grade = getGrade(subject.final.percentage);
//     subject.final.grade_point = getGradePoint(subject.final.grade);
//   });

//   return {
//     term1: Object.fromEntries(
//       Object.entries(subjects).map(([name, data]) => [name, data.term1])
//     ),
//     term2: Object.fromEntries(
//       Object.entries(subjects).map(([name, data]) => [name, data.term2])
//     ),
//     final: Object.fromEntries(
//       Object.entries(subjects).map(([name, data]) => [name, data.final])
//     ),
//   };
// }

// function processCoScholasticData(grades) {
//   const result = {
//     term1: {},
//     term2: {},
//   };

//   grades.forEach((grade) => {
//     if (grade.term === 'term1') {
//       result.term1[grade.subject_name] = grade.grade;
//     } else if (grade.term === 'term2') {
//       result.term2[grade.subject_name] = grade.grade;
//     }
//   });

//   return result;
// }

// function getGrade(percentage) {
//   if (percentage >= 91) return 'A1';
//   if (percentage >= 81) return 'A2';
//   if (percentage >= 71) return 'B1';
//   if (percentage >= 61) return 'B2';
//   if (percentage >= 51) return 'C1';
//   if (percentage >= 41) return 'C2';
//   if (percentage >= 33) return 'D';
//   return 'E';
// }

// function getGradePoint(grade) {
//   const gradePoints = {
//     A1: 10.0,
//     A2: 9.0,
//     B1: 8.0,
//     B2: 7.0,
//     C1: 6.0,
//     C2: 5.0,
//     D: 4.0,
//     E: 0.0,
//   };
//   return gradePoints[grade] || 0;
// }

// function calculateCGPA(finalSubjects) {
//   const subjects = Object.values(finalSubjects);
//   if (subjects.length === 0) {
//     return { grade: 'E', percentage: 0, cgpa: 0 };
//   }

//   const totalGradePoints = subjects.reduce((sum, sub) => sum + sub.grade_point, 0);
//   const totalMarks = subjects.reduce((sum, sub) => sum + sub.marks, 0);
//   const totalMaxMarks = subjects.reduce((sum, sub) => sum + sub.max_marks, 0);

//   const cgpa = parseFloat((totalGradePoints / subjects.length).toFixed(2));
//   const percentage = parseFloat(((totalMarks / totalMaxMarks) * 100).toFixed(2));
//   const grade = getGrade(percentage);

//   return { grade, percentage, cgpa };
// }

//new from here
export async function generateMarksheet(student_id, school_id, academic_year) {
  // Step 1 — pehle student info lo, class_id aur section_id chahiye
  const studentInfo = await schoolAdminModel.getStudentInfo(
    student_id,
    school_id,
  );
  if (!studentInfo) throw new Error("Student not found");

  const { class_id, section_id } = studentInfo;

  // Step 2 — baaki sab parallel
  const [scholasticRows, coScholasticRows, attendance, gradeRules] =
    await Promise.all([
      schoolAdminModel.getScholasticMarks({
        school_id,
        student_id,
        class_id,
        section_id,
        academic_year,
      }),
      schoolAdminModel.getCoScholasticGrades({
        school_id,
        student_id,
        academic_year,
      }),
      schoolAdminModel.getStudentAttendance({
        school_id,
        student_id,
        academic_year,
      }),
      schoolAdminModel.getGradeRules(school_id),
    ]);

  const scholasticByTerm = buildScholasticStructure(scholasticRows, gradeRules);
  const scholasticResult = calculateWeightedMarks(scholasticByTerm);
  const coScholastic = buildCoScholasticStructure(coScholasticRows);
  const { cgpa, overall_percentage } = calculateOverall(
    scholasticResult,
    gradeRules,
  );

  return {
    student_info: studentInfo,
    academic_year,
    attendance: {
      total_working_days: attendance.total_working_days || 0,
      present_days: attendance.total_attendance || 0,
    },
    scholastic: scholasticResult,
    co_scholastic: coScholastic,
    cgpa,
    overall_percentage,
  };
}

// ------------------------------------------------------------------
// Build: { term1: { [exam_id]: { exam_name, weightage, subjects:{} } } }
// ------------------------------------------------------------------
function buildScholasticStructure(rows, gradeRules) {
  const structure = {};

  for (const row of rows) {
    const term = row.term;
    const examId = row.exam_id;

    if (!structure[term]) structure[term] = {};

    if (!structure[term][examId]) {
      structure[term][examId] = {
        exam_id: examId,
        exam_name: row.exam_name,
        weightage_percentage: parseFloat(row.weightage_percentage) || 0,
        subjects: {},
      };
    }

    const subjectId = row.subject_id;
    const percentage =
      !row.is_absent && row.marks_obtained !== null
        ? parseFloat(((row.marks_obtained / row.max_marks) * 100).toFixed(2))
        : null;

    structure[term][examId].subjects[subjectId] = {
      subject_id: row.subject_id,
      subject_name: row.subject_name,
      max_marks: parseFloat(row.max_marks),
      min_passing_marks: parseFloat(row.min_passing_marks),
      marks_obtained: row.is_absent
        ? null
        : row.marks_obtained !== null
          ? parseFloat(row.marks_obtained)
          : null,
      is_absent: !!row.is_absent,
      percentage,
      grade:
        !row.is_absent && percentage !== null
          ? getGrade(percentage, gradeRules) // ← table se
          : row.is_absent
            ? "AB"
            : "--",
    };
  }

  return structure;
}

// ------------------------------------------------------------------
// Calculate weighted total per term + subject-wise aggregated total
// ------------------------------------------------------------------
function calculateWeightedMarks(scholasticByTerm) {
  const result = {};

  for (const [term, exams] of Object.entries(scholasticByTerm)) {
    result[term] = {
      exams: {}, // keyed by exam_id, value = exam object with subjects
      subject_totals: {}, // aggregated across all exams in this term (weighted)
      term_percentage: 0,
    };

    let totalWeightage = 0;
    let weightedPercentageSum = 0;

    for (const [examId, examData] of Object.entries(exams)) {
      const examObj = {
        exam_id: examData.exam_id,
        exam_name: examData.exam_name,
        weightage_percentage: examData.weightage_percentage,
        subjects: examData.subjects,
        exam_total_obtained: 0,
        exam_total_max: 0,
        exam_percentage: 0,
      };

      // Compute exam-level totals
      for (const sub of Object.values(examData.subjects)) {
        examObj.exam_total_max += sub.max_marks;
        if (!sub.is_absent && sub.marks_obtained !== null) {
          examObj.exam_total_obtained += sub.marks_obtained;
        }
      }

      examObj.exam_percentage =
        examObj.exam_total_max > 0
          ? parseFloat(
              (
                (examObj.exam_total_obtained / examObj.exam_total_max) *
                100
              ).toFixed(2),
            )
          : 0;

      // Weighted contribution
      if (examData.weightage_percentage > 0) {
        weightedPercentageSum +=
          (examObj.exam_percentage * examData.weightage_percentage) / 100;
        totalWeightage += examData.weightage_percentage;
      }

      result[term].exams[examId] = examObj;

      // Aggregate subject-wise across exams (for marksheet row per subject)
      for (const [subId, sub] of Object.entries(examData.subjects)) {
        if (!result[term].subject_totals[subId]) {
          result[term].subject_totals[subId] = {
            subject_id: sub.subject_id,
            subject_name: sub.subject_name,
            per_exam: {}, // exam_name → marks
            total_obtained: 0,
            total_max: 0,
          };
        }

        result[term].subject_totals[subId].per_exam[examData.exam_name] = {
          marks_obtained: sub.marks_obtained,
          max_marks: sub.max_marks,
          is_absent: sub.is_absent,
          grade: sub.grade,
        };

        result[term].subject_totals[subId].total_max += sub.max_marks;
        if (!sub.is_absent && sub.marks_obtained !== null) {
          result[term].subject_totals[subId].total_obtained +=
            sub.marks_obtained;
        }
      }
    }

    // Normalize if weightages don't sum to 100
    result[term].term_percentage =
      totalWeightage > 0
        ? parseFloat(
            ((weightedPercentageSum / totalWeightage) * 100).toFixed(2),
          )
        : 0;
  }

  return result;
}

// ------------------------------------------------------------------
// Co-scholastic
// ------------------------------------------------------------------
function buildCoScholasticStructure(rows) {
  const result = { term1: {}, term2: {} };

  for (const row of rows) {
    result[row.term][row.subject_id] = {
      subject_id: row.subject_id,
      subject_name: row.subject_name,
      grade: row.grade,
    };
  }

  return result;
}

// ------------------------------------------------------------------
// Overall CGPA from all terms combined
// ------------------------------------------------------------------
function calculateOverall(scholasticResult, gradeRules) {
  let totalObtained = 0;
  let totalMax = 0;

  for (const term of Object.values(scholasticResult)) {
    for (const subTotal of Object.values(term.subject_totals)) {
      totalObtained += subTotal.total_obtained;
      totalMax += subTotal.total_max;
    }
  }

  const overall_percentage =
    totalMax > 0
      ? parseFloat(((totalObtained / totalMax) * 100).toFixed(2))
      : 0;

  const gradePoint = getGradePoint(overall_percentage, gradeRules);

  return {
    overall_percentage,
    cgpa: gradePoint.toFixed(1),
  };
}

// ------------------------------------------------------------------
// CBSE grade helpers
// ------------------------------------------------------------------
function getGrade(percentage, gradeRules) {
  if (!gradeRules || gradeRules.length === 0) return "--";

  const rule = gradeRules.find(
    (r) => percentage >= r.min_percentage && percentage <= r.max_percentage,
  );

  return rule ? rule.grade : "--";
}

function getGradePoint(percentage, gradeRules) {
  if (!gradeRules || gradeRules.length === 0) return 0;

  const rule = gradeRules.find(
    (r) => percentage >= r.min_percentage && percentage <= r.max_percentage,
  );

  return rule ? parseFloat(rule.grade_point) : 0;
}

export async function generateAdmitCardService({
  school_id,
  exam_id,
  class_id,
  section_id,
  student_id,
}) {
  // Get school info
  const school = await schoolAdminModel.getSchoolInfo(school_id);
  if (!school) {
    throw new Error("School not found");
  }

  // Get exam info
  const exam = await schoolAdminModel.getExamById(exam_id);
  if (!exam) {
    throw new Error("Exam not found");
  }

  // Get class and section info
  const classInfo = await schoolAdminModel.getClassById(class_id);
  const sectionInfo = await schoolAdminModel.getSectionById(section_id);

  // Get exam timetable
  const timetable = await schoolAdminModel.getExamTimetableForAdmitCard({
    exam_id,
    class_id,
    section_id,
  });

  if (!timetable || timetable.length === 0) {
    throw new Error("No exam schedule found for this class");
  }

  // Get students
  let students;
  if (student_id) {
    students = await schoolAdminModel.getStudentForAdmitCard({
      school_id,
      class_id,
      section_id,
      student_id,
    });
  } else {
    students = await schoolAdminModel.getStudentsForAdmitCard({
      school_id,
      class_id,
      section_id,
    });
  }

  if (!students || students.length === 0) {
    throw new Error("No students found");
  }

  // 🆕 BASE_URL from environment
  const BASE_URL = process.env.BASE_URL || "http://localhost:5000";

  // Format response
  return {
    school_info: {
      school_name: school.school_name,
      address: school.address,
      phone: school.phone,
      email: school.email,
      website: school.website || "",
    },
    exam_info: {
      exam_id: exam.exam_id,
      exam_name: exam.exam_name,
      academic_year: exam.academic_year,
      start_date: exam.start_date,
      end_date: exam.end_date,
    },
    class_info: {
      class_name: classInfo.class_name,
      section_name: sectionInfo.section_name,
    },
    students: students.map((student) => ({
      student_id: student.student_id,
      name: student.name,
      roll_no: student.roll_no,
      admission_no: student.admission_no,
      reg_no: student.admission_no,
      dob: student.dob,
      father_name: student.father_name,
      mother_name: student.mother_name,
      address: student.address,

      // // Convert path and add BASE_URL
      // student_photo_url: student.student_photo
      //   ? `${BASE_URL}/${student.student_photo.replace(/\\/g, '/')}`
      //   : null,
      student_photo_url: getFullUrl(student.student_photo), // used from utils

      exam_schedule: timetable.map((schedule) => ({
        exam_date: formatDate(schedule.exam_date),
        day: getDayName(schedule.exam_date),
        shift: schedule.shift || "1st",
        start_time: formatTime(schedule.start_time),
        end_time: formatTime(schedule.end_time),
        subject_name: schedule.subject_name,
        room_no: schedule.room_no || "",
      })),
    })),
    instructions: [
      "Re-Examination will not be conducted in any circumstances.",
      "All the students will report in the school at 07:30 A.M Sharp.",
    ],
  };
}

// Helper functions
function formatDate(date) {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}

function getDayName(date) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const d = new Date(date);
  return days[d.getDay()];
}

function formatTime(time) {
  // time is in HH:MM:SS format from database
  const [hours, minutes] = time.split(":");
  const h = parseInt(hours);
  const ampm = h >= 12 ? "PM" : "AM";
  const displayHour = h % 12 || 12;
  return `${String(displayHour).padStart(2, "0")}:${minutes} ${ampm}`;
}

//////////////////////////////////////Transport fee/////////////////////////////////////

// ============================================================
// ROUTE SERVICES
// ============================================================

export async function createRouteService(school_id, body) {
  const { route_name, vehicle_no, driver_name, driver_phone } = body;

  if (!route_name) throw new Error("route_name is required");

  const transport_route_id = await schoolAdminModel.createRoute(school_id, {
    route_name,
    vehicle_no,
    driver_name,
    driver_phone,
  });

  return { transport_route_id };
}

export async function updateRouteService(school_id, body) {
  const {
    transport_route_id,
    route_name,
    vehicle_no,
    driver_name,
    driver_phone,
    status,
  } = body;

  if (!transport_route_id) throw new Error("transport_route_id is required");
  if (!route_name) throw new Error("route_name is required");

  const existing = await schoolAdminModel.getRouteById(
    school_id,
    transport_route_id,
  );
  if (!existing) throw new Error("Route not found");

  const affected = await schoolAdminModel.updateRoute(school_id, {
    transport_route_id,
    route_name,
    vehicle_no,
    driver_name,
    driver_phone,
    status: status ?? existing.status,
  });

  if (!affected) throw new Error("Route update failed");
  return { transport_route_id };
}

export async function deleteRouteService(school_id, body) {
  const { transport_route_id } = body;

  if (!transport_route_id) throw new Error("transport_route_id is required");

  const existing = await schoolAdminModel.getRouteById(
    school_id,
    transport_route_id,
  );
  if (!existing) throw new Error("Route not found");

  const affected = await schoolAdminModel.deleteRoute(
    school_id,
    transport_route_id,
  );
  if (!affected) throw new Error("Route delete failed");

  return { transport_route_id };
}

export async function getRoutesService(school_id) {
  return await schoolAdminModel.getRoutes(school_id);
}

// ============================================================
// STOP SERVICES
// ============================================================

export async function createStopService(school_id, body) {
  const {
    transport_route_id,
    stop_name,
    distance_km,
    base_amount,
    fee_frequency,
    fee_head_id,
  } = body;

  if (!transport_route_id) throw new Error("transport_route_id is required");
  if (!stop_name) throw new Error("stop_name is required");
  if (!base_amount) throw new Error("base_amount is required");
  if (!fee_frequency) throw new Error("fee_frequency is required");
  if (!fee_head_id) throw new Error("fee_head_id is required");

  const route = await schoolAdminModel.getRouteById(
    school_id,
    transport_route_id,
  );
  if (!route) throw new Error("Route not found");

  const transport_route_stop_id = await schoolAdminModel.createStop(school_id, {
    transport_route_id,
    stop_name,
    distance_km,
    base_amount,
    fee_frequency,
    fee_head_id,
  });

  return { transport_route_stop_id };
}

export async function updateStopService(school_id, body) {
  const {
    transport_route_stop_id,
    stop_name,
    distance_km,
    base_amount,
    fee_frequency,
    fee_head_id,
    status,
  } = body;

  if (!transport_route_stop_id)
    throw new Error("transport_route_stop_id is required");
  if (!stop_name) throw new Error("stop_name is required");
  if (!base_amount) throw new Error("base_amount is required");
  if (!fee_frequency) throw new Error("fee_frequency is required");
  if (!fee_head_id) throw new Error("fee_head_id is required");

  const existing = await schoolAdminModel.getStopById(
    school_id,
    transport_route_stop_id,
  );
  if (!existing) throw new Error("Stop not found");

  const affected = await schoolAdminModel.updateStop(school_id, {
    transport_route_stop_id,
    stop_name,
    distance_km,
    base_amount,
    fee_frequency,
    fee_head_id,
    status: status ?? existing.status,
  });

  if (!affected) throw new Error("Stop update failed");
  return { transport_route_stop_id };
}

export async function deleteStopService(school_id, body) {
  const { transport_route_stop_id } = body;

  if (!transport_route_stop_id)
    throw new Error("transport_route_stop_id is required");

  const existing = await schoolAdminModel.getStopById(
    school_id,
    transport_route_stop_id,
  );
  if (!existing) throw new Error("Stop not found");

  const affected = await schoolAdminModel.deleteStop(
    school_id,
    transport_route_stop_id,
  );
  if (!affected) throw new Error("Stop delete failed");

  return { transport_route_stop_id };
}

export async function getStopsService(school_id, query) {
  const { transport_route_id } = query;
  if (!transport_route_id) throw new Error("transport_route_id is required");
  return await schoolAdminModel.getStops(school_id, transport_route_id);
}

// ============================================================
// STUDENT TRANSPORT ASSIGNMENT SERVICE
// ============================================================

export async function assignStudentTransportService(school_id, body) {
  const {
    student_id,
    transport_route_id,
    transport_route_stop_id,
    // academic_year,             // now taking from utility
    // academic_year_end,         // now taking from utility
    assigned_on,
  } = body;

  const { year_name: academic_year, end_date: academic_year_end } = await getCurrentAcademicYear(school_id);

  if (!student_id) throw new Error("student_id is required");
  if (!transport_route_id) throw new Error("transport_route_id is required");
  if (!transport_route_stop_id)
    throw new Error("transport_route_stop_id is required");
  // if (!academic_year) throw new Error("academic_year is required");
  // if (!academic_year_end) throw new Error("academic_year_end is required");
  if (!assigned_on) throw new Error("assigned_on is required");

  const existing = await schoolAdminModel.getActiveStudentTransport(
    student_id,
    academic_year,
  );
  if (existing)
    throw new Error(
      "Student already has active transport assigned for this academic year",
    );

  const stop = await schoolAdminModel.getStopById(
    school_id,
    transport_route_stop_id,
  );
  if (!stop) throw new Error("Stop not found");

  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    let transportFee = await schoolAdminModel.getTransportFeeByStop(
      school_id,
      transport_route_stop_id,
      academic_year,
      connection,
    );

    if (!transportFee) {
      transportFee = await schoolAdminModel.createTransportFee(
        school_id,
        {
          transport_route_stop_id,
          fee_head_id: stop.fee_head_id,
          academic_year,
          base_amount: stop.base_amount,
          fee_frequency: stop.fee_frequency,
        },
        connection,
      );
    }

    //const assignDate = assigned_on || dayjs().format("YYYY-MM-DD");s

    // Step 1 — pehle installments generate karo
    const installments = generateTransportInstallments({
      school_id,
      fee_frequency: transportFee.fee_frequency,
      base_amount: stop.base_amount,
      assigned_on,
      academic_year_end,
    });

    // Step 2 — assigned_amount calculate karo
    const assigned_amount = installments.reduce(
      (sum, i) => sum + parseFloat(i.amount),
      0,
    );

    // Step 3 — student_transport create karo
    const student_transport_id = await schoolAdminModel.createStudentTransport(
      {
        student_id,
        school_id,
        transport_route_id,
        transport_route_stop_id,
        academic_year,
        academic_year_end,
        assigned_on,
      },
      connection,
    );

    // Step 4 — student_transport_fees create karo
    const student_transport_fee_id =
      await schoolAdminModel.createStudentTransportFee(
        {
          student_transport_id,
          student_id,
          school_id,
          transport_fee_id: transportFee.transport_fee_id,
          academic_year,
          assigned_amount, // ← ab sahi order mein hai
        },
        connection,
      );

    // Step 5 — installments mein student_transport_fee_id add karo
    const installmentsWithId = installments.map((i) => ({
      ...i,
      student_transport_fee_id,
    }));

    await schoolAdminModel.createTransportInstallments(
      installmentsWithId,
      connection,
    );

    await connection.commit();

    return {
      student_transport_id,
      student_transport_fee_id,
      total_installments: installmentsWithId.length,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
// ============================================================
// INSTALLMENT GENERATOR
// ============================================================

function generateTransportInstallments({
  school_id,
  fee_frequency,
  base_amount,
  assigned_on,
  academic_year_end,
}) {
  const installments = [];
  const startDate = dayjs(assigned_on);
  const endDate = dayjs(academic_year_end);

  const monthsMap = {
    monthly: 1,
    quarterly: 3,
    half_yearly: 6,
    yearly: 12,
    one_time: 12,
  };

  const months = monthsMap[fee_frequency];

  let current = startDate;
  let installment_no = 1;

  // isSame hataya — simple isBefore use kar rahe hain
  while (current.isBefore(endDate)) {
    const start_due_date = current;
    let end_due_date = current.add(months, "month").subtract(1, "day");

    // agar end_due_date academic year end se aage jaaye toh cap karo
    if (end_due_date.isAfter(endDate)) {
      end_due_date = endDate;
    }

    installments.push({
      school_id,
      installment_no,
      amount: base_amount,
      due_date: end_due_date.format("YYYY-MM-DD"),
      start_due_date: start_due_date.format("YYYY-MM-DD"),
      end_due_date: end_due_date.format("YYYY-MM-DD"),
    });

    current = current.add(months, "month");
    installment_no++;
  }

  return installments;
}

// ============================================================
// DISCONTINUE SERVICE
// ============================================================

export async function discontinueStudentTransportService(school_id, body) {
  const { student_id, academic_year, discontinued_on, discontinue_reason } =
    body;

  if (!student_id) throw new Error("student_id is required");
  if (!academic_year) throw new Error("academic_year is required");
  if (!discontinued_on) throw new Error("discontinued_on is required");

  const existing = await schoolAdminModel.getActiveStudentTransport(
    student_id,
    academic_year,
  );
  if (!existing) throw new Error("No active transport found for this student");

  await schoolAdminModel.discontinueStudentTransport(
    school_id,
    student_id,
    academic_year,
    discontinued_on,
    discontinue_reason,
  );
  await schoolAdminModel.discontinueStudentTransportFee(
    school_id,
    student_id,
    academic_year,
    discontinued_on,
    discontinue_reason,
  );

  return { student_id, academic_year };
}

// ============================================================
// GET SERVICES
// ============================================================

export async function getStudentTransportService(school_id, query) {
  const { student_id, academic_year } = query;
  if (!student_id) throw new Error("student_id is required");
  if (!academic_year) throw new Error("academic_year is required");
  return await schoolAdminModel.getStudentTransportDetails(
    school_id,
    student_id,
    academic_year,
  );
}

export async function getRouteStudentsService(school_id, query) {
  const { transport_route_id, academic_year } = query;
  if (!transport_route_id) throw new Error("transport_route_id is required");
  if (!academic_year) throw new Error("academic_year is required");
  return await schoolAdminModel.getRouteStudents(
    school_id,
    transport_route_id,
    academic_year,
  );
}

export async function getDashboardStatsService(school_id) {
  if (!school_id) {
    throw new Error("school_id is required");
  }

  // Sab counts parallel mein fetch karo — faster response
  const [
    totalStudents,
    totalTeachers,
    totalAccountants,
    totalClasses,
    totalSections,
    todayStudentAttendance,
    todayTeacherAttendance,
    todayAccountantAttendance,
  ] = await Promise.all([
    schoolAdminModel.getTotalStudents(school_id),
    schoolAdminModel.getTotalTeachers(school_id),
    schoolAdminModel.getTotalAccountants(school_id),
    schoolAdminModel.getTotalClasses(school_id),
    schoolAdminModel.getTotalSections(school_id),
    schoolAdminModel.getTodayStudentAttendance(school_id),
    schoolAdminModel.getTodayTeacherAttendance(school_id),
    schoolAdminModel.getTodayAccountantAttendance(school_id),
  ]);

  return {
    total_students: totalStudents,
    total_teachers: totalTeachers,
    total_accountants: totalAccountants,
    total_classes: totalClasses,
    total_sections: totalSections,
    today_student_attendance: todayStudentAttendance,
    today_teacher_attendance: todayTeacherAttendance,
    today_accountant_attendance: todayAccountantAttendance,
  };
}

// to Get all academic years
export async function getAcademicYearsService(school_id) {
  const years = await schoolAdminModel.getAcademicYearsBySchool(school_id);

  if (!years.length) {
    throw new Error("No academic years found");
  }

  return years;
}
