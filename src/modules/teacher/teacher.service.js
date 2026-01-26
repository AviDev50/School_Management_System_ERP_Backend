import bcrypt from 'bcrypt';
import db from "../../config/db.js";
import * as teacherModel from './teacher.model.js';

export async function updateTeacherService(teacher_id, school_id, data) {
  console.log(teacher_id, school_id);
  
  const updatedTeacher = await teacherModel.updateTeacher(
    teacher_id,
    school_id,
    data
  );

  if (!updatedTeacher) {
    throw new Error("Teacher not found or no changes made");
  }

  return updatedTeacher;
}


export async function sendClassNotification(payload, loggedInUser) {

  // if (loggedInUser.role !== 'teacher') {
  //   throw new Error('Only teachers can send class notifications');
  // }

  const {
    class_id,
    section_id,
    title,
    message
  } = payload;

  if (!class_id || !section_id || !title || !message) {
    throw new Error('All fields are required');
  }

  if (title.length > 200) {
    throw new Error('Title too long');
  }

  // 
  //here we check 
  // teacher is assigned to this class or not

  const data = {
    school_id: loggedInUser.school_id,
    class_id,
    section_id,
    title,
    message,
    created_by: loggedInUser.user_id
  };

  const notificationId =
    await teacherModel.createNotification(data);

  return {
    notification_id: notificationId
  };
}

export async function fetchStudentNotifications(loggedInUser) {

  if (loggedInUser.role !== 'student') {
    throw new Error('Only students can view this');
  }

  return await notificationModel.getStudentNotifications(
    loggedInUser.school_id,
    loggedInUser.class_id,
    loggedInUser.section_id
  );
}
