import fs from "fs";

export function buildUpdateQuery(data, allowedFields) {
  const fields = [];
  const values = [];

  for (const key of allowedFields) {
    if (
      data[key] !== undefined &&
      data[key] !== null &&
      data[key] !== ""
    ) {
      fields.push(key === "transfer" ? "`transfer` = ?" : `${key} = ?`);
      values.push(data[key]);
    }
  }

  return { fields, values };
}

export function deleteOldFileIfReplaced(newData, oldData, fieldName) {
  if (
    newData[fieldName] &&              // new file uploaded
    oldData?.[fieldName] &&            // old file exists
    newData[fieldName] !== oldData[fieldName] // path changed
  ) {
    fs.unlink(oldData[fieldName], (err) => {
      if (err) {
        console.error(`Failed to delete old ${fieldName}:`, err.message);
      }
    });
  }
}

