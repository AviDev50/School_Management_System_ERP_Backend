import * as studentImportService from './studentImport.service.js';

export async function importStudents(req, res) {
  try {
    // // super admin check
    // if (req.user.role !== 'super_admin') {
    //   return res.status(403).json({
    //     success: false,
    //     message: "Only super admin can import students"
    //   });
    // }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Excel file is required"
      });
    }

    const school_id = parseInt(req.params.school_id);
    console.log("Parsed school_id:", school_id);
    if (!school_id) {
      return res.status(400).json({
        success: false,
        message: "school_id is required"
      });
    }

    const result = await studentImportService.importStudentsService(
      req.file.buffer,
      school_id
    );

    return res.status(200).json({
      success: true,
      message: "Import completed",
      data: result
    });

  } catch (error) {
    console.error("Import Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
}