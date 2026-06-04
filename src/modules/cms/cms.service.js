import * as cmsModel from "./cms.model.js";

const validPageTypes = ["privacy_policy", "terms_conditions", "about_us"];

export async function getCmsPageService(page_type) {
  if (!validPageTypes.includes(page_type)) {
    throw new Error("Invalid page type");
  }

  const page = await cmsModel.getCmsPageByType(page_type);

  if (!page) {
    throw new Error("Page not found");
  }

  return page;
}

export async function getAllCmsPagesService() {
  const pages = await cmsModel.getAllCmsPages();
  return {
    total: pages.length,
    pages,
  };
}

export async function createCmsPageService(page_type, title, content) {
  if (!validPageTypes.includes(page_type)) {
    throw new Error("Invalid page type");
  }

  if (!title || !content) {
    throw new Error("Title and content are required");
  }

  // Check karo already exist toh nahi karta
  const existing = await cmsModel.getCmsPageByType(page_type);
  if (existing) {
    throw new Error("Page already exists. Use update instead");
  }

  const insertId = await cmsModel.createCmsPage(page_type, title, content);
  return insertId;
}

export async function updateCmsPageService(page_type, title, content) {
  if (!validPageTypes.includes(page_type)) {
    throw new Error("Invalid page type");
  }

  if (!title || !content) {
    throw new Error("Title and content are required");
  }

  const affectedRows = await cmsModel.updateCmsPage(page_type, title, content);

  if (affectedRows === 0) {
    throw new Error("Page not found");
  }

  return true;
}
