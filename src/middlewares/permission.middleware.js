import db from "../config/db.js";

const permissionCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

export const checkPermission = (permissionKey) => {
  return async (req, res, next) => {
    try {
      const userRole = req.user.role;
      const userId = req.user.user_id;
      const schoolId = req.user.school_id;
      
      // Cache key mein user_id bhi add kiya
      const cacheKey = `${userId}:${schoolId}:${permissionKey}`;
      
      // Check cache
      const cached = permissionCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        const hasPermission = cached.hasPermission;
        if (!hasPermission) {
          return res.status(403).json({ 
            success: false,
            error: "You don't have permission to perform this action" 
          });
        }
        return next();
      }
      
      // Step 1: Pehle user_permissions check karo
      const [userPermRows] = await db.query(`
        SELECT up.is_allowed 
        FROM user_permissions up
        JOIN permissions p ON up.permission_id = p.permission_id
        WHERE up.user_id = ? AND up.school_id = ? AND p.key = ?
        LIMIT 1
      `, [userId, schoolId, permissionKey]);
      
      // Agar user level pe entry mili
      if (userPermRows.length > 0) {
        const hasPermission = userPermRows[0].is_allowed === 1;
        permissionCache.set(cacheKey, { hasPermission, expiresAt: Date.now() + CACHE_TTL_MS });
        
        if (!hasPermission) {
          return res.status(403).json({ 
            success: false,
            error: "You don't have permission to perform this action" 
          });
        }
        return next();
      }
      
      // Step 2: User level pe kuch nahi mila, role_permissions check karo
      const [rolePermRows] = await db.query(`
        SELECT 1 
        FROM role_permissions rp
        JOIN permissions p ON rp.permission_id = p.permission_id
        WHERE rp.role = ? AND rp.school_id = ? AND p.key = ?
        LIMIT 1
      `, [userRole, schoolId, permissionKey]);
      
      const hasPermission = rolePermRows.length > 0;
      permissionCache.set(cacheKey, { hasPermission, expiresAt: Date.now() + CACHE_TTL_MS });
      
      if (!hasPermission) {
        return res.status(403).json({ 
          success: false,
          error: "You don't have permission to perform this action" 
        });
      }
      
      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error during permission check' 
      });
    }
  };
};


export const clearPermissionCache = () => {
  permissionCache.clear();
};


export const clearUserPermissionCache = (user_id) => {
  for (const key of permissionCache.keys()) {
    if (key.startsWith(`${user_id}:`)) {
      permissionCache.delete(key);
    }
  }
};
