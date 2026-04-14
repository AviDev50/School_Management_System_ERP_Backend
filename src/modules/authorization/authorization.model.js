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

export async function getPermissionsForUser(user_id, school_id, role) {
  // Step 1: Role level permissions fetch karo
  const [rolePerms] = await db.query(`
    SELECT p.key
    FROM role_permissions rp
    JOIN permissions p ON rp.permission_id = p.permission_id
    WHERE rp.role = ? AND rp.school_id = ?
  `, [role, school_id]);

  // Step 2: User level permissions fetch karo
  const [userPerms] = await db.query(`
    SELECT p.key, up.is_allowed
    FROM user_permissions up
    JOIN permissions p ON up.permission_id = p.permission_id
    WHERE up.user_id = ? AND up.school_id = ?
  `, [user_id, school_id]);

  // Step 3: Role permissions ki keys set banao
  const rolePermSet = new Set(rolePerms.map(r => r.key));

  // Step 4: User level overrides apply karo
  userPerms.forEach(up => {
    if (up.is_allowed === 1) {
      rolePermSet.add(up.key);      // explicitly allow
    } else {
      rolePermSet.delete(up.key);   // explicitly deny
    }
  });

  return [...rolePermSet];
}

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

// Single device logout
export async function deactivateDeviceToken(user_id, device_type) {
  const [result] = await db.query(
    `UPDATE device_tokens 
     SET is_active = 0, updated_at = CURRENT_TIMESTAMP
     WHERE user_id = ? AND device_type = ?`,
    [user_id, device_type]
  );
  return result;
}

// All devices logout
export async function deactivateAllDeviceTokens(user_id) {
  const [result] = await db.query(
    `UPDATE device_tokens 
     SET is_active = 0, updated_at = CURRENT_TIMESTAMP
     WHERE user_id = ?`,
    [user_id]
  );
  return result;
}