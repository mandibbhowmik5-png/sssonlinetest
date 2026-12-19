import fs from "fs/promises";
import path from "path";
import Question from "../models/Question.js";
import { uploadsDir } from "../middleware/uploadMiddleware.js";
import {
  extractMCQsFromImageWithGemini,
  extractMCQsFromPdfWithGemini,
  extractTextFromImage,
  extractTextFromPdf,
  refineQuestionsWithOptionalGemini,
  resolveSafeUploadPath
} from "../services/ocrService.js";
import { parseMCQsFromText } from "../services/mcqParserService.js";

async function mapWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;

  async function runNext() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const runners = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => runNext()
  );
  await Promise.all(runners);
  return results;
}

function normalizeGeminiMcq(item, forceLanguage, subject) {
  const answer = Number(item.correctAnswer);
  const validAnswer = Number.isInteger(answer) && answer >= 0 && answer <= 3 ? answer : -1;
  return {
    question: String(item.question || "").trim(),
    options: Array.isArray(item.options)
      ? [0, 1, 2, 3].map((i) => String(item.options[i] || "").trim())
      : ["", "", "", ""],
    correctAnswer: validAnswer,
    explanation: String(item.explanation || "").trim(),
    language: ["English", "Hindi", "Bengali"].includes(item.language)
      ? item.language
      : forceLanguage || "English",
    subject,
    difficulty: "Medium",
    isVerified: validAnswer >= 0
  };
}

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
      subject = "Mathematics",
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
      }

      const fileResults = await mapWithConcurrency(targetFiles, 3, async (fname) => {
        const fullPath = resolveSafeUploadPath(uploadsDir, fname);
        const ext = path.extname(fullPath).toLowerCase();

        if (ext === ".pdf") {
          const pdfResult = await extractTextFromPdf(fullPath);

          // Fast path for scanned PDFs: send PDF natively to Gemini in 1 call instead of slow page-by-page PNG loop
          if (
            pdfResult.isScannedPdf &&
            useGemini &&
            process.env.GEMINI_API_KEY?.trim()
          ) {
            try {
              const items = await extractMCQsFromPdfWithGemini(
                fullPath,
                forceLanguage || language
              );
              if (Array.isArray(items) && items.length > 0) {
                return {
                  mode: "gemini-pdf",
                  numPages: pdfResult.numPages,
                  scannedPages: [],
                  needsPageRender: false,
                  geminiUsed: true,
                  visionItems: items,
                  text: pdfResult.text || ""
                };
              }
            } catch (err) {
              console.warn(
                "Gemini native PDF extraction failed, falling back:",
                err.message
              );
            }
          }

          return {
            mode: "pdfjs",
            numPages: pdfResult.numPages,
            scannedPages: pdfResult.scannedPages,
            needsPageRender: pdfResult.isScannedPdf,
            geminiUsed: false,
            visionItems: [],
            text: pdfResult.text || ""
          };
        }

        if (useGemini && process.env.GEMINI_API_KEY?.trim()) {
          try {
            const items = await extractMCQsFromImageWithGemini(
              fullPath,
              forceLanguage || language
            );
            if (Array.isArray(items) && items.length > 0) {
              return {
                mode: "gemini-vision",
                numPages: 1,
                scannedPages: [],
                needsPageRender: false,
                geminiUsed: true,
                visionItems: items,
                text: ""
              };
            }
          } catch (err) {
            console.warn(
              "Gemini image extraction failed, falling back to Tesseract:",
              err.message
            );
          }
        }

        const ocrResult = await extractTextFromImage(fullPath, language);
        return {
          mode: "tesseract",
          numPages: 1,
          scannedPages: [],
          needsPageRender: false,
          geminiUsed: false,
          visionItems: [],
          text: ocrResult.text || ""
        };
      });

      for (const r of fileResults) {
        scanMeta.mode = r.mode;
        scanMeta.numPages += r.numPages;
        scanMeta.scannedPages.push(...r.scannedPages);
        if (r.needsPageRender) scanMeta.needsPageRender = true;
        if (r.geminiUsed) scanMeta.geminiUsed = true;
        if (r.visionItems.length > 0) visionQuestions.push(...r.visionItems);
        if (r.text) textChunks.push(r.text);
      }

      combinedText = textChunks.join("\n\n");
      if (visionQuestions.length > 0) {
        req._visionQuestions = visionQuestions;
      }
    }

    let parsedQuestions = [];
    if (Array.isArray(req._visionQuestions) && req._visionQuestions.length > 0) {
      parsedQuestions = req._visionQuestions.map((item) =>
        normalizeGeminiMcq(item, forceLanguage, subject)
      );
    } else if (combinedText.trim()) {
      // Try fast local JS parser first (instant) before calling Gemini cleanup if needed
      parsedQuestions = parseMCQsFromText(combinedText, {
        defaultLanguage:
          ["English", "Hindi", "Bengali"].includes(language) ? language : "English",
        forceLanguage,
        defaultSubject: subject
      });

      if (
        parsedQuestions.length === 0 &&
        useGemini &&
        process.env.GEMINI_API_KEY
      ) {
        try {
          const geminiItems = await refineQuestionsWithOptionalGemini(
            combinedText,
            forceLanguage || language
          );
          if (geminiItems) {
            parsedQuestions = geminiItems.map((item) =>
              normalizeGeminiMcq(item, forceLanguage, subject)
            );
            scanMeta.geminiUsed = true;
          }
        } catch (err) {
          console.warn("Optional Gemini refinement failed, using local JS parser:", err.message);
        }
      }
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
