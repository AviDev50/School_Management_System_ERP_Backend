import bcrypt from 'bcrypt';
import db from "../../config/db.js";
import * as accountantModel from './accountant.model.js';

export async function getAccountantByIdService(accountant_id, school_id, req) {
  const result = await accountantModel.getAccountantById(
    accountant_id,
    school_id,
  );

  if (!result.length) return null;

  const row = result[0];
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const { accountant_photo, aadhar_card, ...safeData } = row;

  return {
    ...safeData,

    accountant_photo_url: accountant_photo
      ? `${baseUrl}/${accountant_photo.replace(/\\/g, "/")}`
      : null,

    aadhar_card_url: aadhar_card
      ? `${baseUrl}/${aadhar_card.replace(/\\/g, "/")}`
      : null,
  };
}

export async function getAccountantAttendanceForAccountantSideService(
  school_id,
  accountant_id
) {
  return await accountantModel.getAccountantAttendanceById(
    school_id,
    accountant_id
  );
}