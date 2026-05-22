import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import db from "../../config/db.js";
import * as superAdminModel from "./superadmin.model.js";

export async function createSchoolWithAdminService(data) {
  const {
    school_name,
    school_code,
    email,
    phone,
    address,
    name,
    user_email,
    password,
    classes,
    year_name,
    start_date,
    end_date,
  } = data;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const schoolId = await superAdminModel.createSchool(
      connection,
      school_name,
      school_code,
      email,
      phone,
      address,
    );

    await superAdminModel.createClasses(connection, schoolId, classes);

    const existing = await superAdminModel.getUserByEmail(
      connection,
      user_email,
    );

    if (existing) {
      throw new Error("Admin email already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userId = await superAdminModel.createUser(connection, {
      name,
      user_email,
      password: hashedPassword,
      role: "school_admin",
      schoolId,
    });

    await superAdminModel.createSchoolAdmin(connection, userId, schoolId);

    await superAdminModel.seedRolePermissions(connection, schoolId);

    await superAdminModel.createAcademicYearForSchool(
      connection,
      schoolId,
      year_name,
      start_date,
      end_date,
    );

    await connection.commit();

    return {
      school_id: schoolId,
      admin_user_id: userId,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function login(email, password) {
  if (!email || !password) throw new Error("Email and password required");

  const superAdmin = await superAdminModel.getSuperAdminByEmail(email);
  if (!superAdmin) throw new Error("Invalid credentials");

  const isMatch = await bcrypt.compare(password, superAdmin.password);
  if (!isMatch) throw new Error("Invalid credentials");

  const token = jwt.sign(
    {
      user_id: superAdmin.super_admin_id,
      role: "SUPER_ADMIN",
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" },
  );

  return {
    token,
    user: { user_id: superAdmin.super_admin_id, role: "SUPER_ADMIN" },
  };
}

export async function updateSchoolService(schoolId, data) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    await superAdminModel.updateSchool(connection, schoolId, data);

    await connection.commit();

    return { school_id: schoolId };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function superAdminLoginService(email, password) {
  console.log("JWT SECRET:", process.env.SUPER_ADMIN_JWT_SECRET);
  const admin = await superAdminModel.getSuperAdminByEmail(email.toLowerCase());

  if (!admin) throw new Error("Invalid credentials");
  if (admin.status !== 1) throw new Error("Account is inactive.");

  const isPasswordValid = await bcrypt.compare(password, admin.password);
  if (!isPasswordValid) throw new Error("Invalid credentials");

  const token = jwt.sign(
    {
      super_admin_id: admin.super_admin_id,
      email: admin.email,
      name: admin.name,
      role: "super_admin",
    },
    process.env.SUPER_ADMIN_JWT_SECRET,
    { expiresIn: "1d" },
  );

  return {
    token,
    admin: {
      super_admin_id: admin.super_admin_id,
      name: admin.name,
      email: admin.email,
    },
  };
}

// Register SuperAdmin
export async function superAdminRegisterService({ name, email, password }) {
  // Email already exist karti hai?
  const existing = await superAdminModel.getSuperAdminByEmail(
    email.toLowerCase(),
  );
  if (existing) throw new Error("Email already exists");

  const hashedPassword = await bcrypt.hash(password, 10);

  const admin = await superAdminModel.createSuperAdmin({
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
  });

  return {
    super_admin_id: admin.super_admin_id,
    name: admin.name,
    email: admin.email,
  };
}

export async function addGradeRules(school_id, rules) {
  for (const rule of rules) {
    if (
      rule.min_percentage === undefined ||
      rule.max_percentage === undefined ||
      !rule.grade ||
      rule.grade_point === undefined
    ) {
      throw new Error(
        "Each rule must have min_percentage, max_percentage, grade, grade_point",
      );
    }

    if (rule.min_percentage >= rule.max_percentage) {
      throw new Error(
        `Invalid range: min_percentage must be less than max_percentage`,
      );
    }
  }

  await superAdminModel.insertGradeRules(school_id, rules);
}

//////////////////////////////academic year management/////////////////////////////////////////

export async function createAcademicYearService(school_id, data) {
  const { year_name, start_date, end_date } = data;

  if (!year_name || !start_date || !end_date) {
    throw new Error("year_name, start_date and end_date are required");
  }

  const yearFormat = /^\d{4}-\d{2}$/;
  if (!yearFormat.test(year_name)) {
    throw new Error("year_name format is invalid, expected format: 2025-26");
  }

  if (new Date(end_date) <= new Date(start_date)) {
    throw new Error("end_date must be after start_date");
  }

  const insertId = await superAdminModel.createAcademicYear(school_id, {
    year_name,
    start_date,
    end_date,
  });

  return { academic_year_id: insertId, year_name, start_date, end_date };
}

// Get current academic year
export async function getCurrentAcademicYearService(school_id) {
  const year = await superAdminModel.getCurrentAcademicYear(school_id);

  if (!year) {
    throw new Error("No current academic year is set");
  }

  return year;
}

// Update academic year
export async function updateAcademicYearService(
  academic_year_id,
  school_id,
  data,
) {
  const { year_name, start_date, end_date, status } = data;

  if (!academic_year_id) {
    throw new Error("academic_year_id is required");
  }

  if (!year_name || !start_date || !end_date) {
    throw new Error("year_name, start_date and end_date are required");
  }

  const yearFormat = /^\d{4}-\d{2}$/;
  if (!yearFormat.test(year_name)) {
    throw new Error("year_name format is invalid, expected format: 2025-26");
  }

  if (new Date(end_date) <= new Date(start_date)) {
    throw new Error("end_date must be after start_date");
  }

  const existing = await superAdminModel.getAcademicYearById(
    academic_year_id,
    school_id,
  );
  if (!existing) {
    throw new Error("Academic year not found");
  }

  if (existing.is_current === 1 && status === 0) {
    throw new Error("Cannot deactivate the current academic year");
  }

  const affectedRows = await superAdminModel.updateAcademicYear(
    academic_year_id,
    school_id,
    { year_name, start_date, end_date, status: status ?? existing.status },
  );

  if (!affectedRows) {
    throw new Error("Update failed, please try again");
  }

  return { academic_year_id, year_name, start_date, end_date };
}

// Set current academic year
export async function setCurrentAcademicYearService(
  academic_year_id,
  school_id,
) {
  if (!academic_year_id) {
    throw new Error("academic_year_id is required");
  }

  const existing = await superAdminModel.getAcademicYearById(
    academic_year_id,
    school_id,
  );
  if (!existing) {
    throw new Error("Academic year not found");
  }

  if (existing.is_current === 1) {
    throw new Error("This academic year is already set as current");
  }

  if (existing.status === 0) {
    throw new Error("Cannot set an inactive academic year as current");
  }

  await superAdminModel.setCurrentAcademicYear(academic_year_id, school_id);

  return { academic_year_id, year_name: existing.year_name };
}

export async function getAllSchoolsService() {
  const schools = await superAdminModel.getAllSchools();

  if (!schools || schools.length === 0) {
    return {
      total: 0,
      schools: [],
    };
  }

  // School aur admin data alag alag structure karo
  const formattedSchools = schools.map((school) => ({
    school_id: school.school_id,
    school_name: school.school_name,
    school_code: school.school_code,
    email: school.email,
    phone: school.phone,
    address: school.address,
    status: school.status,
    created_at: school.created_at,
    updated_at: school.updated_at,
    school_admin: school.admin_id
      ? {
          admin_id: school.admin_id,
          user_id: school.admin_user_id,
          name: school.admin_name,
          email: school.admin_email,
          designation: school.designation,
          status: school.admin_status,
        }
      : null,
  }));

  return {
    total: formattedSchools.length,
    schools: formattedSchools,
  };
}

// Get all school admins
export async function getAllSchoolAdminsService() {
  const admins = await superAdminModel.getAllSchoolAdmins();

  if (!admins || admins.length === 0) {
    return {
      total: 0,
      admins: [],
    };
  }

  return {
    total: admins.length,
    admins,
  };
}

export async function getSchoolByIdService(school_id) {
  const school = await superAdminModel.getSchoolById(school_id);

  if (!school) {
    throw new Error("School not found");
  }

  return school;
}

export async function deleteSchoolService(school_id) {
  await superAdminModel.deleteSchool(school_id);
  return true;
}

export async function restoreSchoolService(school_id) {
  await superAdminModel.restoreSchool(school_id);
  return true;
}

export async function getSchoolAdminByIdService(admin_id) {
  const admin = await superAdminModel.getSchoolAdminById(admin_id);

  if (!admin) {
    throw new Error("School admin not found");
  }

  // Data ko clean structure mein format karo
  return {
    admin: {
      admin_id: admin.admin_id,
      designation: admin.designation,
      status: admin.admin_status,
      created_at: admin.admin_created_at,
      updated_at: admin.admin_updated_at,
    },
    user: {
      user_id: admin.user_id,
      name: admin.name,
      email: admin.user_email,
      role: admin.role,
      status: admin.user_status,
      created_at: admin.user_created_at,
    },
    school: {
      school_id: admin.school_id,
      school_name: admin.school_name,
      school_code: admin.school_code,
      email: admin.school_email,
      phone: admin.school_phone,
      address: admin.school_address,
      status: admin.school_status,
      created_at: admin.school_created_at,
    },
  };
}

export async function getAllSupportTicketsService(filters) {
  const tickets = await superAdminModel.getAllSupportTickets(filters);

  if (!tickets || tickets.length === 0) {
    return {
      total: 0,
      tickets: []
    };
  }

  const formattedTickets = tickets.map(ticket => ({
    support_ticket_id: ticket.support_ticket_id,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    raised_by: {
      user_id: ticket.user_id,
      name: ticket.raised_by_name,
      email: ticket.user_email,
      role: ticket.raised_by_role
    },
    school: {
      school_id: ticket.school_id,
      school_name: ticket.school_name
    },
    raised_at: {
      date: ticket.created_at
        ? new Date(ticket.created_at).toLocaleDateString('en-IN')
        : null,
      time: ticket.created_at
        ? new Date(ticket.created_at).toLocaleTimeString('en-IN')
        : null,
      full: ticket.created_at
    },
    updated_at: ticket.updated_at
  }));

  return {
    total: formattedTickets.length,
    tickets: formattedTickets
  };
}