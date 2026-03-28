import * as superAdminService from "./superadmin.service.js";

export async function createSchoolWithAdmin(req, res) {
  try {
    const {
      school_name,
      email,
      phone,
      address,
      school_code,
      name,
      user_email,
      password,
      classes,
    } = req.body;

    // Required fields
    if (
      !school_name ||
      !email ||
      !phone ||
      !address ||
      !school_code ||
      !name ||
      !user_email ||
      !password
    ) {
      throw new Error("Required fields missing");
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      throw new Error("Invalid school email");
    }

    if (!emailRegex.test(user_email)) {
      throw new Error("Invalid admin email");
    }

    // Phone validation
    const phoneRegex = /^[6-9]\d{9}$/;

    if (!phoneRegex.test(phone)) {
      throw new Error("Invalid phone number");
    }

    // Classes validation
    if (!Array.isArray(classes) || classes.length === 0) {
      throw new Error("At least one class is required");
    }

    const result = await superAdminService.createSchoolWithAdminService(
      req.body,
    );

    return res.status(201).json({
      success: true,
      message: "School and School Admin and Classes created successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getSchoolAdminProfile(req, res) {
  try {
    const userId = req.user.user_id; // from JWT
    const schoolId = req.user.school_id; // from JWT

    const result = await superAdminService.getSchoolAdminProfileService(
      userId,
      schoolId,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function updateSchoolWithAdmin(req, res) {
  try {
    const { school_id } = req.body;
    const data = req.body;

    if (!school_id) {
      throw new Error("school_id is required");
    }

    const result = await superAdminService.updateSchoolService(school_id, data);

    return res.status(200).json({
      success: true,
      message: "School updated successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

// SuperAdmin Login
export async function superAdminLogin(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const result = await superAdminService.superAdminLoginService(
      email,
      password,
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    console.error("SuperAdmin Login Error:", error.message);

    if (error.message === "Invalid credentials") {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }
    if (error.message.includes("inactive")) {
      return res.status(403).json({ success: false, message: error.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

// Register SuperAdmin
export async function superAdminRegister(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email format",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    const result = await superAdminService.superAdminRegisterService({
      name,
      email,
      password,
    });

    return res.status(201).json({
      success: true,
      message: "Super Admin registered successfully",
      data: result,
    });
  } catch (error) {
    console.error("SuperAdmin Register Error:", error.message);

    if (error.message === "Email already exists") {
      return res.status(409).json({ success: false, message: error.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function addGradeRules(req, res) {
  try {
    const { school_id } = req.params;
    const { rules } = req.body;

    if (!rules || !Array.isArray(rules) || rules.length === 0) {
      return res.status(400).json({
        success: false,
        message: "rules array is required",
      });
    }

    await superAdminService.addGradeRules(school_id, rules);

    return res.status(201).json({
      success: true,
      message: "Grade rules added successfully",
    });
  } catch (error) {
    console.error("Add Grade Rules Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}
