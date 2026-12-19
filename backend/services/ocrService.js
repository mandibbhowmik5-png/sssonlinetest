import fs from "fs/promises";
import path from "path";
import Tesseract from "tesseract.js";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

const LANGUAGE_TO_TESSERACT = {
  English: "eng",
  Hindi: "hin+eng",
  Bengali: "ben+eng",
  Multilingual: "eng+ben"
};

/**
 * Extract structured text from a PDF using PDF.js.
 * Preserves line breaks via Y-coordinate grouping and detects scanned pages.
 */
export async function extractTextFromPdf(filePath) {
  const data = new Uint8Array(await fs.readFile(filePath));
  const loadingTask = pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
    disableFontFace: true
  });

  const pdf = await loadingTask.promise;
  const pageTexts = [];
  const scannedPages = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    // Group items by Y coordinate (rounded to 3px buckets) to reconstruct lines cleanly
    const lineBuckets = new Map();
    for (const item of content.items) {
      if (!item.str || !item.str.trim()) continue;
      const y = Math.round((item.transform?.[5] || 0) / 3) * 3;
      const x = item.transform?.[4] || 0;
      if (!lineBuckets.has(y)) lineBuckets.set(y, []);
      lineBuckets.get(y).push({ x, str: item.str });
    }

    const sortedYs = [...lineBuckets.keys()].sort((a, b) => b - a);
    const lines = sortedYs.map((y) => {
      const items = lineBuckets.get(y).sort((a, b) => a.x - b.x);
      return items.map((it) => it.str).join(" ").replace(/\s+/g, " ").trim();
    });

    const text = lines.join("\n").trim();
    pageTexts.push({ page: pageNum, text });

    if (text.length < 30) {
      scannedPages.push(pageNum);
    }
  }

  const combinedText = pageTexts.map((p) => p.text).filter(Boolean).join("\n\n");
  const isScannedPdf =
    pdf.numPages > 0 && scannedPages.length === pdf.numPages && combinedText.length < 40;

  return {
    numPages: pdf.numPages,
    text: combinedText,
    pageTexts,
    scannedPages,
    isScannedPdf
  };
}

/**
 * Extract text from an image file using Tesseract.js (supports eng, hin, ben).
 */
export async function extractTextFromImage(filePath, language = "Multilingual") {
  const tessLang = LANGUAGE_TO_TESSERACT[language] || "eng+ben";
  const result = await Tesseract.recognize(filePath, tessLang, {
    logger: () => {}
  });
  return {
    text: result?.data?.text || "",
    confidence: result?.data?.confidence ?? null,
    languageUsed: tessLang
  };
}

const GEMINI_MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash"];

async function callGeminiGenerateContent(parts, apiKey) {
  let lastStatus = 500;
  for (const model of GEMINI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json"
        }
      }),
      signal: AbortSignal.timeout(45000)
    });

    if (response.ok) {
      const json = await response.json();
      const textContent = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (textContent) {
        const parsed = JSON.parse(textContent);
        if (Array.isArray(parsed)) return parsed;
      }
      return null;
    }

    lastStatus = response.status;
    if (response.status !== 404 && response.status !== 503) {
      break;
    }
  }
  throw new Error(`Optional Gemini API returned ${lastStatus}`);
}

/**
 * Optional Gemini API text cleanup (only if GEMINI_API_KEY is configured).
 * Never required — falls back cleanly to local parser.
 */
export async function refineQuestionsWithOptionalGemini(rawText, language = "English") {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const prompt = `Extract all multiple-choice questions (MCQs) verbatim from the following ${language} CTET exam text. Do NOT invent missing questions, options, or answers. If an answer key is not clearly shown, set correctAnswer to -1. Preserve mathematical symbols and original script (English/Hindi/Bengali). Return strictly a JSON array of objects with keys: question, options (4 strings), correctAnswer (0-3 or -1), explanation, language.\n\nTEXT:\n${rawText.slice(0, 24000)}`;

  return callGeminiGenerateContent([{ text: prompt }], apiKey);
}

/**
 * Optional Gemini Vision MCQ extraction directly from an uploaded image (JPG/PNG).
 */
export async function extractMCQsFromImageWithGemini(filePath, language = "Multilingual") {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const ext = path.extname(filePath).toLowerCase();
  const mimeType = ext === ".png" ? "image/png" : "image/jpeg";
  const base64Data = (await fs.readFile(filePath)).toString("base64");

  const prompt = `Read this CTET exam question paper image carefully (${language} mode). Extract ALL visible multiple-choice questions verbatim. Preserve English, Hindi (Devanagari), Bengali scripts, and mathematical expressions accurately. Do NOT invent missing questions, options, or answers. If an answer key or marked answer is not visible, set correctAnswer to -1. Return strictly a JSON array of objects with keys: question, options (4 strings), correctAnswer (0-3 or -1), explanation, language ("English" | "Hindi" | "Bengali").`;

  return callGeminiGenerateContent(
    [
      { text: prompt },
      { inlineData: { mimeType, data: base64Data } }
    ],
    apiKey
  );
}

/**
 * Native Gemini PDF MCQ extraction in a single request (avoids slow per-page PNG rendering & upload).
 */
export async function extractMCQsFromPdfWithGemini(filePath, language = "Multilingual") {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const stats = await fs.stat(filePath);
  // Keep inline PDF payload under 15 MB
  if (stats.size > 15 * 1024 * 1024) return null;

  const base64Data = (await fs.readFile(filePath)).toString("base64");
  const prompt = `Read this exam question paper PDF carefully (${language} mode). Extract ALL visible multiple-choice questions verbatim across all pages. Preserve English, Bengali scripts, and mathematical expressions accurately. Do NOT invent missing questions, options, or answers. If an answer key or marked answer is not visible, set correctAnswer to -1. Return strictly a JSON array of objects with keys: question, options (4 strings), correctAnswer (0-3 or -1), explanation, language ("English" | "Bengali").`;

  return callGeminiGenerateContent(
    [
      { text: prompt },
      { inlineData: { mimeType: "application/pdf", data: base64Data } }
    ],
    apiKey
  );
}

export function resolveSafeUploadPath(uploadsDir, filename) {
  const baseName = path.basename(String(filename || ""));
  return path.join(uploadsDir, baseName);
}
