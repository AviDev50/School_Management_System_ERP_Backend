import db from "../../config/db.js";

//////////////////////role-permissions////////////////////////////////////////////
// Get all permissions
export async function getAllPermissions() {
  const query = `
        SELECT permission_id, section, \`key\`, description 
        FROM permissions 
        ORDER BY section, permission_id
    `;

  const [rows] = await db.query(query);
  return rows;
}

// Get permissions for a specific role and school
export async function getRolePermissions(role, school_id) {
  console.log(role, school_id);
  const query = `
        SELECT 
            p.permission_id,
            p.section,
            p.\`key\`,
            p.description
        FROM role_permissions rp
        INNER JOIN permissions p ON rp.permission_id = p.permission_id
        WHERE rp.role = ? AND rp.school_id = ?
        ORDER BY p.section, p.permission_id
    `;

  const [rows] = await db.query(query, [role, school_id]);
  return rows;
}

// Validate if permission IDs exist
export async function validatePermissionIds(permissionIds) {
  const placeholders = permissionIds.map(() => "?").join(",");
  const query = `
        SELECT permission_id 
        FROM permissions 
        WHERE permission_id IN (${placeholders})
    `;

  const [rows] = await db.query(query, permissionIds);
  return rows;
}

// Delete ALL permissions for a role and school (used in assign)
export async function deleteAllRolePermissions(role, school_id) {
  const query = `
        DELETE FROM role_permissions 
        WHERE role = ? AND school_id = ?
    `;

  const [result] = await db.query(query, [role, school_id]);
  return result;
}

// Delete SPECIFIC permissions for a role and school (used in remove)
export async function deleteSpecificRolePermissions(
  role,
  permissionIds,
  school_id,
) {
  const placeholders = permissionIds.map(() => "?").join(",");
  const query = `
        DELETE FROM role_permissions 
        WHERE role = ? AND school_id = ? AND permission_id IN (${placeholders})
    `;

  const [result] = await db.query(query, [role, school_id, ...permissionIds]);
  return result;
}

// Insert multiple permissions for a role and school
export async function insertRolePermissions(role, permissionIds, school_id) {
  const values = permissionIds.map((id) => [school_id, role, id]);
  const query = `
        INSERT IGNORE INTO role_permissions (school_id, role, permission_id) 
        VALUES ?
    `;

  const [result] = await db.query(query, [values]);
  return result;
}

// Get user overrides from user_permissions
export async function getUserOverrides(user_id, school_id) {
  const [rows] = await db.query(
    `SELECT permission_id, is_allowed 
     FROM user_permissions 
     WHERE user_id = ? AND school_id = ?`,
    [user_id, school_id],
  );
  return rows;
}

// Get an active user within the current school
export async function getUserById(user_id, school_id) {
  const [rows] = await db.query(
    `SELECT user_id, name, role
     FROM users
     WHERE user_id = ? AND school_id = ? AND status = 1`,
    [user_id, school_id],
  );
  return rows[0] || null;
}

// Delete specific user permission
export async function deleteUserPermission(user_id, permission_id, school_id) {
  const query = `
    DELETE FROM user_permissions 
    WHERE user_id = ? AND permission_id = ? AND school_id = ?
  `;
  await db.query(query, [user_id, permission_id, school_id]);
}

// Insert or Update user permission
export async function upsertUserPermission(
  user_id,
  permission_id,
  is_allowed,
  school_id,
) {
  const query = `
    INSERT INTO user_permissions (user_id, permission_id, is_allowed, school_id)
    VALUES (?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE is_allowed = ?
  `;
  await db.query(query, [
    user_id,
    permission_id,
    is_allowed,
    school_id,
    is_allowed,
  ]);
}
