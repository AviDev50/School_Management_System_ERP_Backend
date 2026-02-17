import * as accountantService from './accountant.service.js';


export async function getAccountantByIdAccountantSide(req, res) {
  try {
    const accountant_id = req.user.accountant_id;
    const school_id = req.user.school_id;

    const data = await accountantService.getAccountantByIdService(
      accountant_id,
      school_id,
      req,
    );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Accountant not found",
      });
    }

    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}
