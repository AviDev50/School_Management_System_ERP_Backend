import * as authService from "./authorization.service.js";
import * as authModel from "./authorization.model.js";

//new with token
export async function login(req, res) {
  try {
    const { user_email, password, device_token, device_type } = req.body;

    if (!user_email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

   // Agar device_token hai toh device_type bhi mandatory hai
if (device_token && !device_type) {
  return res.status(400).json({
    success: false,
    message: "device_type is required when device_token is provided"
  });
}

if (device_token && device_type && !["android", "ios", "web"].includes(device_type)) {
  return res.status(400).json({
    success: false,
    message: "device_type must be android, ios, or web"
  });
}

    const result = await authService.loginService(
      user_email,
      password,
      device_token,
      device_type,
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    console.error("Login Error:", error.message);

    if (error.message === "Invalid credentials") {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (error.message.includes("inactive")) {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message === "Invalid email format") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error. Please try again later.",
    });
  }
}

// Verify Token - Check if JWT token is valid
export async function verifyToken(req, res) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer")) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      });
    }

    const token = authHeader.split(" ")[1];

    // Here we Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Here we Return user data from token
    return res.status(200).json({
      success: true,
      message: "Token is valid",
      data: {
        user_id: decoded.user_id,
        school_id: decoded.school_id,
        role: decoded.role,
        name: decoded.name,
        user_email: decoded.user_email,
      },
    });
  } catch (error) {
    console.error("Verify Token Error:", error.message);

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token expired. Please login again.",
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// Get Current User Info (Protected Route)
export async function getCurrentUser(req, res) {
  try {
    // req.user is set by authMiddleware
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      data: req.user,
    });
  } catch (error) {
    console.error("Get Current User Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// authorization.controller.js
export async function logout(req, res) {
  try {
    const { device_type } = req.body;
    const user_id = req.user.user_id;

    // Agar device_type diya hai toh sirf us device ka token deactivate karo
    // Nahi diya toh us user ke saare tokens deactivate karo
    if (device_type) {
      if (!["android", "ios", "web"].includes(device_type)) {
        return res.status(400).json({
          success: false,
          message: "device_type must be android, ios, or web"
        });
      }
      await authModel.deactivateDeviceToken(user_id, device_type);
    } else {
      await authModel.deactivateAllDeviceTokens(user_id);
    }

    return res.status(200).json({
      success: true,
      message: "Logout successful"
    });

  } catch (error) {
    console.error("Logout Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error. Please try again later."
    });
  }
}
