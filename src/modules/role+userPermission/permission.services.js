import * as permissionModel from "./permission.models.js";
import {
  clearUserPermissionCache,
  clearPermissionCache,
} from "../../middlewares/permission.middleware.js";

//////////////////////role-permissions////////////////////////////////////////////
// Get all permissions grouped by section
export async function getAllPermissions() {
  const permissions = await permissionModel.getAllPermissions();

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
  const permissions = await permissionModel.getRolePermissions(role, school_id);
  return permissions;
}

// Assign multiple permissions to a role
export async function assignRolePermissions(role, permissionIds, school_id) {
  const validPermissions =
    await permissionModel.validatePermissionIds(permissionIds);

  if (validPermissions.length !== permissionIds.length) {
    throw new Error("Some permission IDs are invalid");
  }

  // DELETE mat karo - ye purani permissions delete kar deta hai
  // await permissionModel.deleteAllRolePermissions(role, school_id);

  // Sirf INSERT karo with IGNORE (duplicates skip ho jayenge)
  const result = await permissionModel.insertRolePermissions(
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
  const result = await permissionModel.deleteSpecificRolePermissions(
    role,
    permissionIds,
    school_id,
  );
  return result;
}

///////////////////user_permissions/////////////////////////////////
// Get users by role for dropdown
export async function getUsersByRole(role, school_id) {
  let query = "";

  if (role === "teacher") {
    query = `
      SELECT u.user_id, u.name, u.user_email, t.teacher_id
      FROM users u
      JOIN teachers t ON u.user_id = t.user_id
      WHERE u.role = ? AND u.school_id = ? AND u.status = 1
    `;
  } else if (role === "accountant") {
    query = `
      SELECT u.user_id, u.name, u.user_email, a.accountant_id
      FROM users u
      JOIN accountants a ON u.user_id = a.user_id
      WHERE u.role = ? AND u.school_id = ? AND u.status = 1
    `;
  } else if (role === "student") {
    query = `
      SELECT u.user_id, u.name, u.user_email, s.student_id
      FROM users u
      JOIN students s ON u.user_id = s.user_id
      WHERE u.role = ? AND u.school_id = ? AND u.status = 1
    `;
  }

  const [rows] = await db.query(query, [role, school_id]);
  return rows;
}

export async function getUserById(user_id, school_id) {
  const [rows] = await db.query(
    `SELECT user_id, name, role FROM users WHERE user_id = ? AND school_id = ? AND status = 1`,
    [user_id, school_id],
  );
  return rows[0] || null;
}

// Get user permissions with role default + overrides
export async function getUserPermissions(user_id, school_id) {
  // Step 1: User ki role fetch karo
  const user = await permissionModel.getUserById(user_id, school_id);
  if (!user) {
    throw new Error("User not found");
  }

  // Step 2: Role level permissions fetch karo
  const rolePermissions = await permissionModel.getRolePermissions(
    user.role,
    school_id,
  );

  // Step 3: User level overrides fetch karo
  const userOverrides = await permissionModel.getUserOverrides(
    user_id,
    school_id,
  );

  // Step 4: Override map banao — key: permission_id, value: is_allowed
  const overrideMap = {};
  userOverrides.forEach((o) => {
    overrideMap[o.permission_id] = o.is_allowed;
  });

  // Step 5: Saari permissions fetch karo
  const allPermissions = await permissionModel.getAllPermissions();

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
  // Loop through each permission
  for (const perm of permissions) {
    if (perm.state === "default") {
      // Delete specific permission override
      await permissionModel.deleteUserPermission(
        user_id,
        perm.permission_id,
        school_id,
      );
    } else {
      // Insert or Update permission
      const is_allowed = perm.state === "allowed" ? 1 : 0;
      await permissionModel.upsertUserPermission(
        user_id,
        perm.permission_id,
        is_allowed,
        school_id,
      );
    }
  }

  clearPermissionCache();

  return {
    user_id,
    updated_permissions: permissions.length,
  };
}
