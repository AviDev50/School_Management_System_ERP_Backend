import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import db from "../../config/db.js";
import * as superAdminModel from "./superadmin.model.js";


export async function createSchoolWithAdminService(data) {

  const {
    school_name,
    email,
    phone,
    address,
    school_code,
    name,
    user_email,
    password,
    classes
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
      address
    );

    await superAdminModel.createClasses(
      connection,
      schoolId,
      classes
    );

    const existing = await superAdminModel.getUserByEmail(
      connection,
      user_email
    );

    if (existing) {
      throw new Error("Admin email already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userId = await superAdminModel.createUser(connection,{
      name,
      user_email,
      password: hashedPassword,
      role: "school_admin",
      schoolId
    });

    await superAdminModel.createSchoolAdmin(
      connection,
      userId,
      schoolId
    );

    await superAdminModel.seedRolePermissions(connection, schoolId);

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
    { expiresIn: "1d" }
  );

  return { token, user: { user_id: superAdmin.super_admin_id, role: "SUPER_ADMIN" } };
}

export async function getSchoolAdminProfileService(userId, schoolId) {
  if (!userId || !schoolId) {
    throw new Error("Unauthorized access");
  }

  const profile = await superAdminModel.getSchoolAdminProfile(
    userId,
    schoolId
  );

  if (!profile) {
    throw new Error("School Admin not found");
  }

  return profile;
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
      role: 'super_admin'
    },
    process.env.SUPER_ADMIN_JWT_SECRET,
    { expiresIn: '1d' }
  );

  return {
    token,
    admin: {
      super_admin_id: admin.super_admin_id,
      name: admin.name,
      email: admin.email
    }
  };
}

// Register SuperAdmin
export async function superAdminRegisterService({ name, email, password }) {
  // Email already exist karti hai?
  const existing = await superAdminModel.getSuperAdminByEmail(email.toLowerCase());
  if (existing) throw new Error("Email already exists");

  const hashedPassword = await bcrypt.hash(password, 10);

  const admin = await superAdminModel.createSuperAdmin({
    name,
    email: email.toLowerCase(),
    password: hashedPassword
  });

  return {
    super_admin_id: admin.super_admin_id,
    name: admin.name,
    email: admin.email
  };
}

export async function addGradeRules(school_id, rules) {
  // here we Validate each rule
  for (const rule of rules) {
    if (
      rule.min_percentage === undefined ||
      rule.max_percentage === undefined ||
      !rule.grade ||
      rule.grade_point === undefined
    ) {
      throw new Error("Each rule must have min_percentage, max_percentage, grade, grade_point");
    }

    if (rule.min_percentage >= rule.max_percentage) {
      throw new Error(`Invalid range: min_percentage must be less than max_percentage`);
    }
  }

  await superAdminModel.insertGradeRules(school_id, rules);
}