import db from "../../config/db.js";


export async function getAccountantById(accountant_id, school_id) {
  const connection = await db.getConnection();
  const query = `
    SELECT 
      a.*,
      u.name,
      u.user_email
    FROM accountants a
    JOIN users u ON u.user_id = a.user_id
    WHERE a.accountant_id = ? AND a.school_id = ?
  `;

  const [result] = await connection.query(query, [accountant_id, school_id]);

  return result;
}