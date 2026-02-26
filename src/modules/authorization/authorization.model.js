// import bcrypt from "bcrypt";
// import jwt from "jsonwebtoken";
import db from "../../config/db.js";

//here we  Get user by email (for login)
export async function getUserByEmail(user_email, connection = null) {
  const conn = connection || await db.getConnection();
  try {
    const [users] = await conn.query(
      `SELECT 
        user_id, 
        school_id, 
        name, 
        user_email, 
        password, 
        role, 
        status,
        created_at
      FROM users 
      WHERE user_email = ?`,
      [user_email]
    );
    return users[0] || null;
  } finally {
    if (!connection) conn.release();
  }
}

// Save device token
// export async function saveDeviceToken(user_id, device_token, device_type) {
//   const query = `
//     INSERT INTO device_tokens (user_id, device_token, device_type) 
//     VALUES (?, ?, ?)
//     ON DUPLICATE KEY UPDATE 
//       is_active = 1, 
//       updated_at = CURRENT_TIMESTAMP
//   `;
  
//   const [result] = await db.query(query, [user_id, device_token, device_type]);
//   return result;
// }

// Save device token (update if exists)
export async function saveDeviceToken(user_id, device_token, device_type) {
  const query = `
    INSERT INTO device_tokens (user_id, device_token, device_type, is_active, created_at, updated_at)
    VALUES (?, ?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON DUPLICATE KEY UPDATE
      device_token = VALUES(device_token),
      is_active = 1,
      updated_at = CURRENT_TIMESTAMP
  `;

  const [result] = await db.query(query, [user_id, device_token, device_type]);
  return result;
}

// // Get super admin by email
// export async function getSuperAdminByEmail(email, connection = null) {
//   const conn = connection || await db.getConnection();
//   try {
//     const [admins] = await conn.query(
//       `SELECT 
//         super_admin_id, 
//         name, 
//         email, 
//         password, 
//         status,
//         created_at
//       FROM super_admin 
//       WHERE email = ?`,
//       [email]
//     );
//     return admins[0] || null;
//   } finally {
//     if (!connection) conn.release();
//   }
// }

// // Update last login timestamp
export async function updateLastLogin(userId, connection = null) {
  const conn = connection || await db.getConnection();
  try {
    await conn.query(
      `UPDATE users 
       SET updated_at = CURRENT_TIMESTAMP 
       WHERE user_id = ?`,
      [userId]
    );
  } finally {
    if (!connection) conn.release();
  }
}

// // Update super admin last login
// export async function updateSuperAdminLastLogin(adminId, connection = null) {
//   const conn = connection || await db.getConnection();
//   try {
//     await conn.query(
//       `UPDATE super_admin 
//        SET updated_at = CURRENT_TIMESTAMP 
//        WHERE super_admin_id = ?`,
//       [adminId]
//     );
//   } finally {
//     if (!connection) conn.release();
//   }
// }

export async function getStudentByUserId(user_id, school_id) {
  const [rows] = await db.query(
    `SELECT student_id, class_id, section_id 
     FROM students 
     WHERE user_id = ? AND school_id = ? AND status = 1`,
    [user_id, school_id]
  );
  return rows[0] || null;
}

export async function getTeacherByUserId(user_id, school_id) {
  const [rows] = await db.query(
    `SELECT teacher_id 
     FROM teachers 
     WHERE user_id = ? AND school_id = ? AND status = 1`,
    [user_id, school_id]
  );
  return rows[0] || null;
}

export async function getAccountantByUserId(user_id, school_id) {
  const [rows] = await db.query(
    `SELECT accountant_id 
     FROM accountants 
     WHERE user_id = ? AND school_id = ? AND status = 1`,
    [user_id, school_id]
  );
  return rows[0] || null;
}

export async function getSchoolAdminByUserId(user_id, school_id) {
  const [rows] = await db.query(
    `SELECT admin_id 
     FROM school_admins 
     WHERE user_id = ? AND school_id = ? AND status = 1`,
    [user_id, school_id]
  );
  return rows[0] || null;
}

//here we Check if email exists (for registration validation)
export async function checkEmailExists(user_email, connection = null) {
  const conn = connection || await db.getConnection();
  try {
    const [users] = await conn.query(
      'SELECT user_id FROM users WHERE user_email = ?',
      [user_email]
    );
    return users.length > 0;
  } finally {
    if (!connection) conn.release();
  }
}