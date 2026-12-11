import * as XLSX from 'xlsx';
import bcrypt from 'bcrypt';
import * as studentImportModel from './studentImport.model.js';
import { getCurrentAcademicYear } from "../../utils/academicYear.utils.js";

// Required fields
// const REQUIRED_FIELDS = [
//   'roll_no', 'name', 'email', 'password', 'gender', 'dob',
//   'mobile_number', 'father_name', 'mother_name', 'address',
//   'city', 'state', 'pincode', 'religion', 'blood_group',
//   'category', 'aadhar_number', 'father_mobile', 'father_occupation',
//   'mother_mobile', 'mother_occupation', 'guardian_name',
//   'emergency_contact_number', 'class_name', 'section_name'
// ];

const REQUIRED_FIELDS = [
  'roll_no', 'name','gender', 'dob',
  'mobile_number', 'father_name', 'mother_name',
  'city', 'state','religion', 'blood_group',
  'category', 'aadhar_number', 'father_mobile', 'father_occupation', 'mother_occupation', 'guardian_name', 'class_name', 'section_name'
];


const VALID_GENDERS = ['male', 'female', 'other'];
//const VALID_CATEGORIES = ['General', 'OBC', 'SC/ST'];
const VALID_BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

// Excel numeric date → DD-MM-YYYY
function formatDOB(value) {
  if (!value) return null;
  if (typeof value === "number") {
    const date = new Date((value - 25569) * 86400 * 1000);
    const day = String(date.getUTCDate()).padStart(2, "0");
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const year = date.getUTCFullYear();
    return `${day}-${month}-${year}`;
  }
  return value.toString().trim();
}

// DD-MM-YYYY → YYYY-MM-DD (MySQL format)
function convertDobForDB(dob) {
  const [day, month, year] = dob.split('-');
  return `${year}-${month}-${day}`;
}

export async function importStudentsService(fileBuffer, school_id) {

  // Step 1: Excel parse
  const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  if (!rows || rows.length === 0) {
    throw new Error("Excel file mein koi data nahi hai");
  }

  // Step 2: Headers check
  const fileHeaders = Object.keys(rows[0]);
  const missingHeaders = REQUIRED_FIELDS.filter(f => !fileHeaders.includes(f));
  if (missingHeaders.length > 0) {
    throw new Error(`Excel mein yeh columns missing hain: ${missingHeaders.join(', ')}`);
  }

  // Step 3: School exist check
  const schoolExists = await studentImportModel.checkSchoolExists(school_id);
  if (!schoolExists) {
    throw new Error("School not found");
  }

  // Step 4: Academic year
  const { year_name: academic_year } = await getCurrentAcademicYear(school_id);

  // Step 5: Classes aur sections fetch (ek baar DB se)
  const classes = await studentImportModel.getClassesBySchool(school_id);
  const sections = await studentImportModel.getSectionsBySchool(school_id);

  console.log("Classes:", classes);
  console.log("Sections:", sections);

  // classMap: { 'class 1': 64, 'class 2': 65 }
  const classMap = {};
  classes.forEach(c => {
    classMap[c.class_name.toLowerCase().trim()] = c.class_id;
  });

  // sectionMap: { '64_a': 4, '64_b': 5 }
  const sectionMap = {};
  sections.forEach(s => {
    const key = `${s.class_id}_${s.section_name.toLowerCase().trim()}`;
    sectionMap[key] = s.section_id;
  });

  console.log("classMap:", classMap);
  console.log("sectionMap:", sectionMap);

  // Step 6: Existing emails fetch
  const existingEmails = await studentImportModel.getAllEmails();
  const emailSet = new Set(existingEmails.map(e => e.user_email.toLowerCase()));

  // Step 7: Row by row validate
  const validRows = [];
  const errorRows = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;
    const errors = [];

    // Required fields blank check
    for (const field of REQUIRED_FIELDS) {
      if (!row[field] || row[field].toString().trim() === '') {
        errors.push(`${field} is required`);
      }
    }

    if (errors.length > 0) {
      errorRows.push({ row: rowNum, errors });
      continue;
    }

    // Gender validate
    if (!VALID_GENDERS.includes(row.gender.toLowerCase().trim())) {
      errors.push(`gender must be male, female or other`);
    }

    // Category validate
    // if (!VALID_CATEGORIES.includes(row.category.toString().trim())) {
    //   errors.push(`category must be General, OBC or SC/ST`);
    // }

    // Blood group validate
    if (!VALID_BLOOD_GROUPS.includes(row.blood_group.toString().trim())) {
      errors.push(`blood_group invalid`);
    }

    // DOB validate
    const dob = formatDOB(row.dob);
    const dobRegex = /^\d{2}-\d{2}-\d{4}$/;
    if (!dob || !dobRegex.test(dob)) {
      errors.push(`dob format must be DD-MM-YYYY`);
    }

    // Email validate
    // const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    // const emailClean = row.email.toString().toLowerCase().trim();
    // if (!emailRegex.test(emailClean)) {
    //   errors.push(`email format invalid`);
    // } else if (emailSet.has(emailClean)) {
    //   errors.push(`email already exists: ${emailClean}`);
    // }

    // Class validate — classMap se lookup
    const classKey = row.class_name.toString().toLowerCase().trim();
    const class_id = classMap[classKey];
    if (!class_id) {
      errors.push(`class_name "${row.class_name}" not found in DB`);
    }

    // Section validate — class_id resolve hone ke baad hi
    let section_id = null;
    if (class_id) {
      console.log({
  excelClass: row.class_name,
  excelSection: row.section_name,
  class_id,
  searchingKey: `${class_id}_${row.section_name.toString().toLowerCase().trim()}`
});
      const sectionKey = `${class_id}_${row.section_name.toString().toLowerCase().trim()}`;
      section_id = sectionMap[sectionKey];
      if (!section_id) {
        errors.push(`section_name "${row.section_name}" not found for class "${row.class_name}"`);
      }
    }

    if (errors.length > 0) {
      errorRows.push({ row: rowNum, errors });
      continue;
    }

    // Valid row — push karo
    validRows.push({
      ...row,
      email: emailClean,
      dob: dob,
      class_id,
      section_id,
      academic_year
    });

    // Duplicate email same file mein catch karo
    emailSet.add(emailClean);
  }

  // Step 8: Errors hain toh insert mat karo
  if (errorRows.length > 0) {
    return {
      success: false,
      message: "Validation failed, no student inserted.",
      total_rows: rows.length,
      valid_rows: validRows.length,
      error_rows: errorRows.length,
      errors: errorRows
    };
  }

  // Step 9: Sab valid — DB insert
  const result = await studentImportModel.bulkInsertStudents(validRows, school_id);

  return {
    success: true,
    message: "Students imported successfully",
    total_rows: rows.length,
    inserted: result.inserted,
    failed: result.failed,
    failedRows: result.failedRows
  };
}