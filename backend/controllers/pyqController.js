import mongoose from "mongoose";
import Pyq from "../models/Pyq.js";
import {
  buildStudentClassFilter,
  canStudentAccessClass,
  normalizeContentClass
} from "../utils/classAccess.js";

function sanitizePdfFilename(name) {
  const base = String(name || "pyq-paper.pdf")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_");
  return base.toLowerCase().endsWith(".pdf") ? base : `${base}.pdf`;
}

function serializePyq(doc) {
  return {
    _id: doc._id,
    title: doc.title,
    description: doc.description || "",
    year: doc.year || "",
    classLevel: doc.classLevel || "All",
    subject: doc.subject || "Mathematics",
    language: doc.language || "English",
    fileName: doc.fileName || "",
    fileSize: doc.fileSize || 0,
    hasFile: (doc.fileSize || 0) > 0,
    externalUrl: doc.externalUrl || "",
    createdAt: doc.createdAt
  };
}

/**
 * POST /api/pyqs
 * Admin uploads a PYQ PDF (stored persistently in MongoDB) or posts a PDF link for Class 11, Class 12, or Both.
 */
export async function createPyq(req, res, next) {
  try {
    const {
      title,
      description = "",
      year = "",
      classLevel = "All",
      subject = "Mathematics",
      language = "English",
      externalUrl = ""
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: "PYQ title is required."
      });
    }

    const cleanExternalUrl = String(externalUrl || "").trim();
    if (cleanExternalUrl && !/^https?:\/\//i.test(cleanExternalUrl)) {
      return res.status(400).json({
        success: false,
        message: "External PDF link must start with http:// or https://"
      });
    }

    if (!req.file && !cleanExternalUrl) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file or provide a PDF link."
      });
    }

    const safeLang = ["English", "Bengali", "Multilingual"].includes(language)
      ? language
      : "English";

    const pyq = await Pyq.create({
      title: String(title).trim(),
      description: String(description).trim(),
      year: String(year).trim(),
      classLevel: normalizeContentClass(classLevel, "All"),
      subject: String(subject || "Mathematics").trim() || "Mathematics",
      language: safeLang,
      fileName: req.file ? sanitizePdfFilename(req.file.originalname) : "",
      mimeType: req.file ? req.file.mimetype : "application/pdf",
      fileSize: req.file ? req.file.size : 0,
      ...(req.file ? { pdfData: req.file.buffer } : {}),
      externalUrl: cleanExternalUrl,
      uploadedBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "PYQ PDF posted successfully.",
      pyq: serializePyq(pyq)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/pyqs
 * Students only see PYQs for their selected class (plus "All"); Admins see both Class 11 & Class 12.
 */
export async function getPyqs(req, res, next) {
  try {
    const isAdmin = req.user.role === "admin";
    if (!isAdmin && !req.user.studentClass) {
      return res.status(403).json({
        success: false,
        code: "CLASS_REQUIRED",
        message: "Please select your class (Class 11 or Class 12) to view PYQs."
      });
    }

    const filter = {};
    if (!isAdmin) {
      filter.classLevel = buildStudentClassFilter(req.user.studentClass);
    } else if (req.query.classLevel && req.query.classLevel !== "All") {
      filter.classLevel = req.query.classLevel;
    }

    if (req.query.language && req.query.language !== "All") {
      filter.language = req.query.language;
    }

    if (req.query.search && String(req.query.search).trim()) {
      const regex = {
        $regex: String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i"
      };
      filter.$or = [{ title: regex }, { year: regex }, { description: regex }];
    }

    const docs = await Pyq.find(filter)
      .sort({ year: -1, createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      pyqs: docs.map(serializePyq)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/pyqs/:id/file
 * Streams the stored PYQ PDF after enforcing student class access.
 */
export async function getPyqFile(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid PYQ ID."
      });
    }

    const pyq = await Pyq.findById(req.params.id).select("+pdfData");
    if (!pyq) {
      return res.status(404).json({
        success: false,
        message: "PYQ PDF not found."
      });
    }

    if (
      req.user.role !== "admin" &&
      !canStudentAccessClass(req.user.studentClass, pyq.classLevel)
    ) {
      return res.status(403).json({
        success: false,
        message: `Access denied. This PYQ belongs to ${pyq.classLevel}.`
      });
    }

    if (!pyq.pdfData || pyq.pdfData.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No embedded PDF file found for this PYQ."
      });
    }

    const disposition = req.query.download === "1" ? "attachment" : "inline";
    const fileName = sanitizePdfFilename(pyq.fileName || `${pyq.title}.pdf`);

    res.setHeader("Content-Type", pyq.mimeType || "application/pdf");
    res.setHeader("Content-Disposition", `${disposition}; filename="${fileName}"`);
    res.setHeader("Content-Length", pyq.pdfData.length);
    return res.send(pyq.pdfData);
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/pyqs/:id
 * Admin updates PYQ details, classLevel, or replaces PDF file.
 */
export async function updatePyq(req, res, next) {
  try {
    const existing = await Pyq.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "PYQ not found."
      });
    }

    const { title, description, year, classLevel, language, externalUrl } =
      req.body;

    if (title !== undefined && String(title).trim()) {
      existing.title = String(title).trim();
    }
    if (description !== undefined) {
      existing.description = String(description).trim();
    }
    if (year !== undefined) {
      existing.year = String(year).trim();
    }
    if (classLevel !== undefined) {
      existing.classLevel = normalizeContentClass(
        classLevel,
        existing.classLevel || "All"
      );
    }
    if (["English", "Bengali", "Multilingual"].includes(language)) {
      existing.language = language;
    }
    if (externalUrl !== undefined) {
      const cleanUrl = String(externalUrl).trim();
      if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
        return res.status(400).json({
          success: false,
          message: "External PDF link must start with http:// or https://"
        });
      }
      existing.externalUrl = cleanUrl;
    }
    if (req.file) {
      existing.fileName = sanitizePdfFilename(req.file.originalname);
      existing.mimeType = req.file.mimetype;
      existing.fileSize = req.file.size;
      existing.pdfData = req.file.buffer;
    }

    await existing.save();

    return res.json({
      success: true,
      message: "PYQ updated successfully.",
      pyq: serializePyq(existing)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/pyqs/:id
 * Admin deletes a PYQ PDF.
 */
export async function deletePyq(req, res, next) {
  try {
    const deleted = await Pyq.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "PYQ not found."
      });
    }

    return res.json({
      success: true,
      message: "PYQ deleted successfully."
    });
  } catch (error) {
    next(error);
  }
}
