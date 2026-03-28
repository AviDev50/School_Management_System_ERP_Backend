import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import * as authModel from "./authorization.model.js";

//new login service with device_token
export async function loginService(
  user_email,
  password,
  device_token = null,
  device_type = null,
) {
  if (!user_email || !password) {
    throw new Error("Email and password are required");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(user_email)) {
    throw new Error("Invalid email format");
  }

  const user = await authModel.getUserByEmail(user_email.toLowerCase());

  if (!user) {
    throw new Error("Invalid credentials");
  }

  if (user.status !== 1) {
    throw new Error(
      "Account is inactive. Please contact your school administrator.",
    );
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new Error("Invalid credentials");
  }

  await authModel.updateLastLogin(user.user_id);

  // Save device token if provided
  if (device_token && device_type) {
    try {
      await authModel.saveDeviceToken(user.user_id, device_token, device_type);
    } catch (tokenError) {
      console.error("Error saving device token:", tokenError);
      // Don't fail login if token save fails
    }
  }

  // Role-specific data fetch...
  let roleSpecificData = {};

  if (user.role === "student") {
    const student = await authModel.getStudentByUserId(
      user.user_id,
      user.school_id,
    );
    if (student) {
      roleSpecificData = {
        student_id: student.student_id,
        class_id: student.class_id,
        section_id: student.section_id,
      };
    }
  } else if (user.role === "teacher") {
    const teacher = await authModel.getTeacherByUserId(
      user.user_id,
      user.school_id,
    );
    if (teacher) {
      roleSpecificData = {
        teacher_id: teacher.teacher_id,
      };
    }
  } else if (user.role === "accountant") {
    const accountant = await authModel.getAccountantByUserId(
      user.user_id,
      user.school_id,
    );
    if (accountant) {
      roleSpecificData = {
        accountant_id: accountant.accountant_id,
      };
    }
  } else if (user.role === "school_admin") {
    const admin = await authModel.getSchoolAdminByUserId(
      user.user_id,
      user.school_id,
    );
    if (admin) {
      roleSpecificData = {
        admin_id: admin.admin_id,
      };
    }
  }

  // Permissions fetch karo
  const permissions = await authModel.getPermissionsForUser(
    user.user_id,
    user.school_id,
    user.role,
  );

  const token = jwt.sign(
    {
      user_id: user.user_id,
      school_id: user.school_id,
      role: user.role,
      name: user.name,
      user_email: user.user_email,
      ...roleSpecificData,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "30d" },
  );

  return {
    token,
    user: {
      user_id: user.user_id,
      school_id: user.school_id,
      name: user.name,
      user_email: user.user_email,
      role: user.role,
      ...roleSpecificData,
      device_token,
      permissions,
    },
  };
}
