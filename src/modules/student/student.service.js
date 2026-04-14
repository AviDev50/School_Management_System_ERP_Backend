import db from "../../config/db.js";
import bcrypt from 'bcrypt';
import * as studentModel from './student.model.js';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import * as schoolAdminModel from "../schooladmin/schooladmin.model.js"

export async function getStudentAttendanceForStudentSideService(
  school_id,
  student_id
) {
  return await studentModel.getStudentAttendanceByStudentId(
    school_id,
    student_id
  );
}

///////////////homework/////////////////////////////////////////////////////////////////
export async function submitHomework(req) {
  const { homework_id } = req.body;
  const { student_id, school_id } = req.user;

  if (!homework_id) {
    throw new Error("Homework ID required");
  }

  const mapping = await studentModel.getHomeworkStudent(
    homework_id,
    student_id,
    school_id,
  );

  if (!mapping) {
    throw new Error("Homework not assigned to this student");
  }

  if (mapping.status === "submitted" || mapping.status === "checked") {
    throw new Error("Homework already submitted");
  }

  if (mapping.is_active !== 1) {
    throw new Error("Homework not assigned to this student");
  }

  // 🔹 Single PDF — optional, null bhi allowed
  const attachment = req.file
    ? req.file.path.replace(/\\/g, "/")
    : null;

  await studentModel.submitHomework({
    homework_id,
    student_id,
    attachment,
  });

  return {
    homework_id,
    submitted_file: attachment ? true : false,
  };
}

export async function getStudentHomeworkSubjectWiseService({
  student_id,
  school_id,
  baseUrl,
}) {
  if (!student_id) throw new Error("Student ID missing");
  if (!school_id)  throw new Error("School ID missing");

  const rows = await studentModel.getStudentHomeworkSubjectWise(
    student_id,
    school_id,
  );

  return rows.map((hw) => ({
    subject_id:   hw.subject_id,
    subject_name: hw.subject_name,
    homework_id:  hw.homework_id,
    description:  hw.description,
    due_date:     hw.due_date,
    status:       hw.status,
    submitted_at: hw.submitted_at,

    // Teacher ki PDF — optional
    attachment: hw.attachment
      ? { type: "pdf", url: `${baseUrl}/${hw.attachment}` }
      : null,

    // Student ki submitted PDF — optional
    submitted_file: hw.submission_file
      ? { type: "pdf", url: `${baseUrl}/${hw.submission_file}` }
      : null,
  }));
}

