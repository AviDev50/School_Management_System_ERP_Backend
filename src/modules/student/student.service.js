import db from "../../config/db.js";
// modules/student/student.service.js
import bcrypt from 'bcrypt';
import * as studentModel from './student.model.js';

export async function getStudentByIdService(
  student_id,
  school_id,
  class_id,
  section_id,
  req
) {
  const result = await studentModel.getStudentById(
    student_id,
    school_id,
    class_id,
    section_id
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

export async function getStudentAttendanceForStudentSideService(
  school_id,
  student_id
) {
  return await studentModel.getStudentAttendanceByStudentId(
    school_id,
    student_id
  );
}