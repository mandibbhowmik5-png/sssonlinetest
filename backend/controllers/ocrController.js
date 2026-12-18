import fs from "fs/promises";
import path from "path";
import Question from "../models/Question.js";
import { uploadsDir } from "../middleware/uploadMiddleware.js";
import {
  extractMCQsFromImageWithGemini,
  extractTextFromImage,
  extractTextFromPdf,
  refineQuestionsWithOptionalGemini,
  resolveSafeUploadPath
} from "../services/ocrService.js";
import { parseMCQsFromText } from "../services/mcqParserService.js";

/**
 * GET /api/ocr/status
 */
export function getOcrStatus(_req, res) {
  return res.json({
    success: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim())
  });
}

/**
 * POST /api/ocr/upload
 * Uploads a PDF or image (or rendered PDF page PNGs) to backend/uploads/.
 */
export async function uploadOcrFiles(req, res, next) {
  try {
    const files = req.files && req.files.length > 0 ? req.files : req.file ? [req.file] : [];
    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF, JPG, JPEG, or PNG file."
      });
    }

    const uploaded = files.map((file) => ({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      fileType: file.mimetype === "application/pdf" ? "pdf" : "image"
    }));

    return res.status(201).json({
      success: true,
      message: `${uploaded.length} file(s) uploaded successfully.`,
      file: uploaded[0],
      files: uploaded
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/ocr/scan
 * Runs PDF.js / Tesseract.js OCR and parses structured MCQ JSON.
 * Supports:
 *   - { filename, language, subject, forceLanguage, useGemini }
 *   - { filenames: [...], ... } (e.g., multi-page scanned PDF rendered to PNGs)
 *   - { rawText, ... } (direct text re-parse)
 */
export async function scanUploadedFiles(req, res, next) {
  try {
    const {
      filename,
      filenames,
      rawText,
      language = "Multilingual",
      forceLanguage = "",
      subject = "Child Development & Pedagogy",
      useGemini = false
    } = req.body;

    let combinedText = "";
    let scanMeta = {
      mode: "text",
      numPages: 0,
      scannedPages: [],
      needsPageRender: false,
      geminiUsed: false
    };

    if (typeof rawText === "string" && rawText.trim()) {
      combinedText = rawText;
    } else {
      const targetFiles = Array.isArray(filenames) && filenames.length > 0
        ? filenames
        : filename
        ? [filename]
        : [];

      if (targetFiles.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Provide filename, filenames, or rawText to scan."
        });
      }

      const textChunks = [];
      const visionQuestions = [];

      for (const fname of targetFiles) {
        const fullPath = resolveSafeUploadPath(uploadsDir, fname);
        try {
          await fs.access(fullPath);
        } catch {
          return res.status(404).json({
            success: false,
            message: `Uploaded file not found: ${fname}`
          });
        }

        const ext = path.extname(fullPath).toLowerCase();
        if (ext === ".pdf") {
          const pdfResult = await extractTextFromPdf(fullPath);
          scanMeta.mode = "pdfjs";
          scanMeta.numPages += pdfResult.numPages;
          scanMeta.scannedPages.push(...pdfResult.scannedPages);
          if (pdfResult.isScannedPdf) {
            scanMeta.needsPageRender = true;
          }
          if (pdfResult.text) {
            textChunks.push(pdfResult.text);
          }
        } else {
          scanMeta.numPages += 1;
          let handledByVision = false;
          if (useGemini && process.env.GEMINI_API_KEY?.trim()) {
            try {
              const items = await extractMCQsFromImageWithGemini(
                fullPath,
                forceLanguage || language
              );
              if (Array.isArray(items) && items.length > 0) {
                visionQuestions.push(...items);
                scanMeta.mode = "gemini-vision";
                scanMeta.geminiUsed = true;
                handledByVision = true;
              }
            } catch (err) {
              console.warn(
                "Gemini image extraction failed, falling back to Tesseract:",
                err.message
              );
            }
          }

          if (!handledByVision) {
            const ocrResult = await extractTextFromImage(fullPath, language);
            scanMeta.mode = "tesseract";
            if (ocrResult.text) {
              textChunks.push(ocrResult.text);
            }
          }
        }
      }

      combinedText = textChunks.join("\n\n");
      if (visionQuestions.length > 0) {
        req._visionQuestions = visionQuestions;
      }
    }

    let parsedQuestions = [];
    if (Array.isArray(req._visionQuestions) && req._visionQuestions.length > 0) {
      parsedQuestions = req._visionQuestions.map((item) => ({
        question: String(item.question || "").trim(),
        options: Array.isArray(item.options)
          ? [0, 1, 2, 3].map((i) => String(item.options[i] || "").trim())
          : ["", "", "", ""],
        correctAnswer:
          Number.isInteger(Number(item.correctAnswer)) &&
          Number(item.correctAnswer) >= 0 &&
          Number(item.correctAnswer) <= 3
            ? Number(item.correctAnswer)
            : -1,
        explanation: String(item.explanation || "").trim(),
        language: ["English", "Hindi", "Bengali"].includes(item.language)
          ? item.language
          : forceLanguage || "English",
        subject,
        difficulty: "Medium",
        isVerified:
          Number.isInteger(Number(item.correctAnswer)) &&
          Number(item.correctAnswer) >= 0
      }));
    } else if (useGemini && process.env.GEMINI_API_KEY && combinedText.trim()) {
      try {
        const geminiItems = await refineQuestionsWithOptionalGemini(
          combinedText,
          forceLanguage || language
        );
        if (geminiItems) {
          parsedQuestions = geminiItems.map((item) => ({
            question: String(item.question || "").trim(),
            options: Array.isArray(item.options)
              ? [0, 1, 2, 3].map((i) => String(item.options[i] || "").trim())
              : ["", "", "", ""],
            correctAnswer:
              Number.isInteger(Number(item.correctAnswer)) &&
              Number(item.correctAnswer) >= 0 &&
              Number(item.correctAnswer) <= 3
                ? Number(item.correctAnswer)
                : -1,
            explanation: String(item.explanation || "").trim(),
            language: ["English", "Hindi", "Bengali"].includes(item.language)
              ? item.language
              : forceLanguage || "English",
            subject,
            difficulty: "Medium",
            isVerified:
              Number.isInteger(Number(item.correctAnswer)) &&
              Number(item.correctAnswer) >= 0
          }));
          scanMeta.geminiUsed = true;
        }
      } catch (err) {
        console.warn("Optional Gemini refinement failed, using local JS parser:", err.message);
      }
    }

    if (parsedQuestions.length === 0 && combinedText.trim()) {
      parsedQuestions = parseMCQsFromText(combinedText, {
        defaultLanguage:
          ["English", "Hindi", "Bengali"].includes(language) ? language : "English",
        forceLanguage,
        defaultSubject: subject
      });
    }

    // Mark potential duplicates against existing database questions
    const existingDocs = await Question.find({}, "questionText").lean();
    const existingSet = new Set(
      existingDocs.map((q) =>
        String(q.questionText || "").toLowerCase().replace(/\s+/g, " ").trim()
      )
    );

    const enrichedQuestions = parsedQuestions.map((q) => ({
      ...q,
      isDuplicateInDb: existingSet.has(
        String(q.question || "").toLowerCase().replace(/\s+/g, " ").trim()
      )
    }));

    return res.json({
      success: true,
      rawText: combinedText,
      questions: enrichedQuestions,
      count: enrichedQuestions.length,
      meta: scanMeta
    });
  } catch (error) {
    next(error);
  }
}
