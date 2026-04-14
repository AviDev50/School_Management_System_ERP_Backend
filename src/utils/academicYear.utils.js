import db from "../config/db.js";

// Get current academic year
export async function getCurrentAcademicYears(school_id) {
  const [rows] = await db.query(
    `SELECT academic_year_id, year_name, start_date, end_date
     FROM academic_years
     WHERE school_id = ? AND is_current = 1 
     AND deleted_at IS NULL AND status = 1
     LIMIT 1`,
    [school_id]
  );
  return rows[0] || null;
}

// Ye function saari services mein use hoga
// Frontend se academic_year lene ki zarurat nahi padegi ab hamko 
export async function getCurrentAcademicYear(school_id) {
  const year = await getCurrentAcademicYears(school_id);

  if (!year) {
    throw new Error("Koi current academic year set nahi hai. School admin se contact karo.");
  }

  return year;

}
