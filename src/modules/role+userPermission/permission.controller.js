import * as permissionService from "./permission.services.js"
import {clearUserPermissionCache,clearPermissionCache} from '../../middlewares/permission.middleware.js';

//////////////////////role-permissions////////////////////////////////////////////

// Get all permissions grouped by section
export async function getAllPermissions(req, res) {
    try {
        const permissions = await permissionService.getAllPermissions();

        return res.status(200).json({
            success: true,
            message: 'Permissions fetched successfully',
            data: permissions
        });
    } catch (error) {
        console.error('Get all permissions error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch permissions',
            error: error.message
        });
    }
};

// Get permissions for a specific role
export async function getRolePermissions(req, res) {
    try {
        const { role } = req.params;
        const { school_id } = req.user; // ← token se
        console.log(req.user)

        const validRoles = ['school_admin', 'teacher', 'student', 'accountant'];
        if (!validRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role. Must be one of: school_admin, teacher, student, accountant'
            });
        }

        const permissions = await permissionService.getRolePermissions(role, school_id);

        return res.status(200).json({
            success: true,
            message: `Permissions for ${role} fetched successfully`,
            data: {
                role: role,
                permissions: permissions
            }
        });
    } catch (error) {
        console.error('Get role permissions error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch role permissions',
            error: error.message
        });
    }
};

// Assign multiple permissions to a role
export async function assignRolePermissions(req, res) {
    try {
        const { role, permission_ids } = req.body;
        const { school_id } = req.user;

        if (!role || !permission_ids) {
            return res.status(400).json({
                success: false,
                message: 'Role and permission_ids are required'
            });
        }

        const validRoles = ['school_admin', 'teacher', 'student', 'accountant'];
        if (!validRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role. Must be one of: school_admin, teacher, student, accountant'
            });
        }

        if (!Array.isArray(permission_ids) || permission_ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'permission_ids must be a non-empty array'
            });
        }

        if (!permission_ids.every(id => Number.isInteger(id) && id > 0)) {
            return res.status(400).json({
                success: false,
                message: 'All permission_ids must be valid positive integers'
            });
        }

        const result = await permissionService.assignRolePermissions(role, permission_ids, school_id);
        
         //here we clearing all cached permissions
         clearPermissionCache();

        return res.status(200).json({
            success: true,
            message: 'Permissions assigned successfully',
            data: result
        });
    } catch (error) {
        console.error('Assign role permissions error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to assign permissions',
            error: error.message
        });
    }
};

// Remove single or multiple permissions from a role
export async function removeRolePermission(req, res) {
    try {
        const { role, permission_ids } = req.body;
        const { school_id } = req.user;

        if (!role || !permission_ids) {
            return res.status(400).json({
                success: false,
                message: 'Role and permission_ids are required'
            });
        }

        const validRoles = ['school_admin', 'teacher', 'student', 'accountant'];
        if (!validRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role. Must be one of: school_admin, teacher, student, accountant'
            });
        }

        let permissionIds = Array.isArray(permission_ids) ? permission_ids : [permission_ids];

        if (permissionIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'permission_ids cannot be empty'
            });
        }

        if (!permissionIds.every(id => Number.isInteger(id) && id > 0)) {
            return res.status(400).json({
                success: false,
                message: 'All permission_ids must be valid positive integers'
            });
        }

        const result = await permissionService.removeRolePermissions(role, permissionIds, school_id);
        
        clearPermissionCache();

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'No permissions found to remove for this role'
            });
        }

        return res.status(200).json({
            success: true,
            message: `${result.affectedRows} permission(s) removed successfully`,
            data: {
                role: role,
                removed_count: result.affectedRows,
                permission_ids: permissionIds
            }
        });
    } catch (error) {
        console.error('Remove role permission error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to remove permissions',
            error: error.message
        });
    }
};

// Get all users by role (dropdown ke liye)
export async function getUsersByRole(req, res) {
  try {
    const { role } = req.params;
    const { school_id } = req.user;

    const validRoles = ["teacher", "student", "accountant"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role. Must be one of: teacher, student, accountant",
      });
    }

    const users = await permissionService.getUsersByRole(role, school_id);

    return res.status(200).json({
      success: true,
      message: `Users fetched successfully`,
      data: users,
    });
  } catch (error) {
    console.error("Get users by role error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
      error: error.message,
    });
  }
}

// Get specific user permissions (role default + user overrides)
export async function getUserPermissions(req, res) {
  try {
    const { user_id } = req.params;
    const { school_id } = req.user;

    const permissions = await permissionService.getUserPermissions(
      user_id,
      school_id
    );

    return res.status(200).json({
      success: true,
      message: "User permissions fetched successfully",
      data: permissions,
    });
  } catch (error) {
    console.error("Get user permissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch user permissions",
      error: error.message,
    });
  }
}

// Save user permission overrides
export async function saveUserPermissions(req, res) {
  try {
    const { user_id, permissions } = req.body;
    const { school_id } = req.user;

    if (!user_id || !permissions) {
      return res.status(400).json({
        success: false,
        message: "user_id and permissions are required",
      });
    }

    if (!Array.isArray(permissions)) {
      return res.status(400).json({
        success: false,
        message: "permissions must be an array",
      });
    }

    const result = await permissionService.saveUserPermissions(
      user_id,
      permissions,
      school_id
    );
      
      clearUserPermissionCache(user_id);

    return res.status(200).json({
      success: true,
      message: "User permissions saved successfully",
      data: result,
    });
  } catch (error) {
    console.error("Save user permissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save user permissions",
      error: error.message,
    });
  }
}
