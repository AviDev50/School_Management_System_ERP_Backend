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
      year_name,
      start_date,
      end_date,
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

////////////////////////////////////////academic year management///////////////////////////////////////////////
export async function createAcademicYear(req, res) {
  try {
    const { school_id, ...data } = req.body;

    const result = await superAdminService.createAcademicYearService(
      school_id,
      data,
    );

    return res.status(201).json({
      success: true,
      message: "Academic year created successfully",
      data: result,
    });
  } catch (error) {
    console.error("Create Academic Year Error:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "This academic year already exists",
      });
    }

    if (
      error.message.includes("required") ||
      error.message.includes("invalid") ||
      error.message.includes("must be after")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// Get current academic year
export async function getCurrentAcademicYear(req, res) {
  try {
    const { school_id } = req.query;
    const result =
      await superAdminService.getCurrentAcademicYearService(school_id);

    return res.status(200).json({
      success: true,
      message: "Current academic year fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get Current Academic Year Error:", error.message);

    if (error.message.includes("No current")) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

export async function updateAcademicYear(req, res) {
  try {
    const {
      school_id,
      academic_year_id,
      year_name,
      start_date,
      end_date,
      status,
    } = req.body;

    const result = await superAdminService.updateAcademicYearService(
      academic_year_id,
      school_id,
      { year_name, start_date, end_date, status },
    );

    return res.status(200).json({
      success: true,
      message: "Academic year updated successfully",
      data: result,
    });
  } catch (error) {
    console.error("Update Academic Year Error:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "This academic year already exists",
      });
    }

    if (
      error.message.includes("required") ||
      error.message.includes("invalid") ||
      error.message.includes("must be after") ||
      error.message.includes("Cannot deactivate")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

export async function setCurrentAcademicYear(req, res) {
  try {
    const { school_id, academic_year_id } = req.body;

    const result = await superAdminService.setCurrentAcademicYearService(
      academic_year_id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: `${result.year_name} has been set as the current academic year`,
      data: result,
    });
  } catch (error) {
    console.error("Set Current Academic Year Error:", error.message);

    if (
      error.message.includes("already set") ||
      error.message.includes("Cannot set an inactive") ||
      error.message.includes("required")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// GET /api/superadmin/getAllSchoolDetails
export async function getAllSchoolDetails(req, res) {
  try {
    const result = await superAdminService.getAllSchoolsService();

    return res.status(200).json({
      success: true,
      message: "All schools fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get All Schools Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// GET /api/superadmin/getAllSchoolAdminDetails
export async function getAllSchoolAdminDetails(req, res) {
  try {
    const result = await superAdminService.getAllSchoolAdminsService();

    return res.status(200).json({
      success: true,
      message: "All school admins fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get All School Admins Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// GET /api/superadmin/getSchoolDetails/:school_id
export async function getSchoolDetails(req, res) {
  try {
    const { school_id } = req.params;

    if (!school_id || isNaN(school_id)) {
      return res.status(400).json({
        success: false,
        message: "Valid school_id is required",
      });
    }

    const result = await superAdminService.getSchoolByIdService(
      Number(school_id),
    );

    return res.status(200).json({
      success: true,
      message: "School details fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get School Details Error:", error.message);

    if (error.message === "School not found") {
      return res.status(404).json({
        success: false,
        message: "School not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// DELETE /api/superadmin/deleteSchool/:school_id
export async function deleteSchool(req, res) {
  try {
    const { school_id } = req.params;

    if (!school_id || isNaN(school_id)) {
      return res.status(400).json({
        success: false,
        message: "Valid school_id is required",
      });
    }

    await superAdminService.deleteSchoolService(Number(school_id));

    return res.status(200).json({
      success: true,
      message: "School deleted successfully",
    });
  } catch (error) {
    console.error("Delete School Error:", error.message);

    if (error.message === "School not found") {
      return res.status(404).json({
        success: false,
        message: "School not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// PATCH /api/superadmin/restoreSchool/:school_id
export async function restoreSchool(req, res) {
  try {
    const { school_id } = req.params;

    if (!school_id || isNaN(school_id)) {
      return res.status(400).json({
        success: false,
        message: "Valid school_id is required",
      });
    }

    await superAdminService.restoreSchoolService(Number(school_id));

    return res.status(200).json({
      success: true,
      message: "School restored successfully",
    });
  } catch (error) {
    console.error("Restore School Error:", error.message);

    if (error.message === "School not found") {
      return res.status(404).json({
        success: false,
        message: "School not found",
      });
    }

    if (error.message === "School is already active") {
      return res.status(400).json({
        success: false,
        message: "School is already active",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// GET /api/superadmin/getSchoolAdminProfile/:admin_id
export async function getSchoolAdminProfile(req, res) {
  try {
    const { admin_id } = req.params;

    if (!admin_id || isNaN(admin_id)) {
      return res.status(400).json({
        success: false,
        message: "Valid admin_id is required",
      });
    }

    const result = await superAdminService.getSchoolAdminByIdService(
      Number(admin_id),
    );

    return res.status(200).json({
      success: true,
      message: "School admin profile fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get School Admin Profile Error:", error.message);

    if (error.message === "School admin not found") {
      return res.status(404).json({
        success: false,
        message: "School admin not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

export async function getSupportTickets(req, res) {
  try {
    // Query params se filters lenge
    const { raised_by_role, status, date, school_id } = req.query;

    // Role validate karo agar diya ho
    const validRoles = ['school_admin', 'teacher', 'student', 'accountant', 'parent'];
    if (raised_by_role && !validRoles.includes(raised_by_role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Valid roles: ${validRoles.join(', ')}`
      });
    }

    // Status validate karo agar diya ho
    const validStatuses = ['open', 'in_progress', 'closed'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Valid statuses: ${validStatuses.join(', ')}`
      });
    }

    // Date validate karo agar diya ho (YYYY-MM-DD)
    if (date && isNaN(Date.parse(date))) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD"
      });
    }

    const filters = { raised_by_role, status, date, school_id };
    const result = await superAdminService.getAllSupportTicketsService(filters);

    return res.status(200).json({
      success: true,
      message: "Support tickets fetched successfully",
      data: result
    });

  } catch (error) {
    console.error("Get Support Tickets Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
}
