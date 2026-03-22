import jwt from 'jsonwebtoken';

export async function superAdminMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: "No token provided"
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.SUPER_ADMIN_JWT_SECRET);

    // Role check — sirf super_admin allowed
    if (decoded.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: "Access denied. Super Admin only."
      });
    }

    req.superAdmin = decoded;
    next();

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: "Token expired" });
    }
    return res.status(401).json({ success: false, message: "Invalid token" });
  }
}



// // Extra security layer for register we use in production
// router.post('/register', validateSuperAdminSecret, superAdminController.superAdminRegister);

// Middleware
export function validateSuperAdminSecret(req, res, next) {
  const secret = req.headers['x-super-admin-secret'];
  if (secret !== process.env.SUPER_ADMIN_REGISTER_SECRET) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }
  next();
}