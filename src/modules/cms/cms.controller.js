import * as cmsService from "./cms.service.js";

// GET /api/cms/:page_type  (Public)
export async function getCmsPage(req, res) {
  try {
    const { page_type } = req.params;

    const result = await cmsService.getCmsPageService(page_type);

    return res.status(200).json({
      success: true,
      message: "Page fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get CMS Page Error:", error.message);

    if (error.message === "Invalid page type") {
      return res.status(400).json({
        success: false,
        message:
          "Invalid page type. Valid types: privacy_policy, terms_conditions, about_us",
      });
    }

    if (error.message === "Page not found") {
      return res.status(404).json({
        success: false,
        message: "Page not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// GET /api/superadmin/getAllCmsPages  (Super Admin)
export async function getAllCmsPages(req, res) {
  try {
    const result = await cmsService.getAllCmsPagesService();

    return res.status(200).json({
      success: true,
      message: "All CMS pages fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get All CMS Pages Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// POST /api/superadmin/createCmsPage  (Super Admin)
export async function createCmsPage(req, res) {
  try {
    const { page_type, title, content } = req.body;
    console.log("CREATE CMS API HIT");

    if (!page_type || !title || !content) {
      return res.status(400).json({
        success: false,
        message: "page_type, title and content are required",
      });
    }

    const insertId = await cmsService.createCmsPageService(
      page_type,
      title,
      content,
    );

    return res.status(201).json({
      success: true,
      message: "Page created successfully",
      data: { cms_page_id: insertId },
    });
  } catch (error) {
    console.error("Create CMS Page Error:", error.message);

    if (error.message === "Invalid page type") {
      return res.status(400).json({
        success: false,
        message:
          "Invalid page type. Valid types: privacy_policy, terms_conditions, about_us",
      });
    }

    if (error.message === "Page already exists. Use update instead") {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// PUT /api/superadmin/updateCmsPage/:page_type  (Super Admin)
export async function updateCmsPage(req, res) {
  try {
    //const { page_type } = req.params;
    const { page_type, title, content } = req.body;

    if (!title || !content) {
      return res.status(400).json({
        success: false,
        message: "Title and content are required",
      });
    }

    await cmsService.updateCmsPageService(page_type, title, content);

    return res.status(200).json({
      success: true,
      message: "Page updated successfully",
    });
  } catch (error) {
    console.error("Update CMS Page Error:", error.message);

    if (error.message === "Invalid page type") {
      return res.status(400).json({
        success: false,
        message:
          "Invalid page type. Valid types: privacy_policy, terms_conditions, about_us",
      });
    }

    if (error.message === "Page not found") {
      return res.status(404).json({
        success: false,
        message: "Page not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}
