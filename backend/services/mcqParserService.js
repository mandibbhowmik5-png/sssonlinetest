const BENGALI_DIGITS = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9"
};

const DEVANAGARI_DIGITS = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9"
};

const OPTION_LETTER_TO_INDEX = {
  a: 0,
  b: 1,
  c: 2,
  d: 3,
  "1": 0,
  "2": 1,
  "3": 2,
  "4": 3,
  "ক": 0,
  "খ": 1,
  "গ": 2,
  "ঘ": 3,
  "अ": 0,
  "ब": 1,
  "स": 2,
  "द": 3
};

function toAsciiDigits(str) {
  return String(str || "").replace(/[০-৯०-९]/g, (ch) => {
    return BENGALI_DIGITS[ch] ?? DEVANAGARI_DIGITS[ch] ?? ch;
  });
}

export function detectLanguage(text, fallback = "English") {
  const sample = String(text || "");
  const bengaliMatches = (sample.match(/[\u0980-\u09FF]/g) || []).length;
  const hindiMatches = (sample.match(/[\u0900-\u097F]/g) || []).length;

  if (bengaliMatches >= 6 && bengaliMatches >= hindiMatches) return "Bengali";
  if (hindiMatches >= 6 && hindiMatches > bengaliMatches) return "Hindi";
  if (bengaliMatches > 0 && hindiMatches === 0) return "Bengali";
  if (hindiMatches > 0 && bengaliMatches === 0) return "Hindi";
  return ["English", "Hindi", "Bengali"].includes(fallback) ? fallback : "English";
}

function mapAnswerTokenToIndex(token) {
  if (!token) return -1;
  const cleaned = toAsciiDigits(String(token).trim().toLowerCase()).replace(
    /[^a-d1-4কখগঘअसदब]/g,
    ""
  );
  if (!cleaned) return -1;
  const firstChar = cleaned[0];
  return OPTION_LETTER_TO_INDEX[firstChar] !== undefined
    ? OPTION_LETTER_TO_INDEX[firstChar]
    : -1;
}

/**
 * Extract trailing Answer Key block (e.g. "Answer Key: 1. A  2. C  3-B") if present.
 */
function extractAnswerKeyMap(rawText) {
  const map = new Map();
  const keySectionMatch = rawText.match(
    /(?:answer\s*key|answers|উত্তরমালা|उत्तर\s*कुंजी|ans\s*key)\s*[:\-]?\s*([\s\S]+)$/i
  );
  const searchArea = keySectionMatch ? keySectionMatch[1] : "";
  if (!searchArea) return { map, bodyText: rawText };

  const pairRegex =
    /(?:^|[\s,;])([0-9০-৯०-९]{1,3})\s*[\.\)\-:\s]+\(?([A-Da-d1-4ক-ঘअ-द])\)?(?=\s|$|[,;])/g;
  let match;
  let pairCount = 0;
  while ((match = pairRegex.exec(searchArea)) !== null) {
    const qNum = Number(toAsciiDigits(match[1]));
    const ansIdx = mapAnswerTokenToIndex(match[2]);
    if (qNum > 0 && ansIdx >= 0) {
      map.set(qNum, ansIdx);
      pairCount += 1;
    }
  }

  if (pairCount >= 2 && keySectionMatch.index !== undefined) {
    return {
      map,
      bodyText: rawText.slice(0, keySectionMatch.index)
    };
  }
  return { map: new Map(), bodyText: rawText };
}

/**
 * Split a line that contains multiple inline options, e.g. "(A) Foo (B) Bar (C) Baz (D) Qux"
 */
function splitInlineOptions(line) {
  const inlinePattern =
    /(?:^|\s)(\([A-Da-dকখগঘअसदब]\)|[A-Da-dকখগঘअसदब][\.\)])\s+/g;
  const matches = [...line.matchAll(inlinePattern)];
  if (matches.length <= 1) {
    return [line];
  }

  const parts = [];
  if (matches[0].index > 0) {
    const prefix = line.slice(0, matches[0].index).trim();
    if (prefix) parts.push(prefix);
  }
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index + (matches[i][0].startsWith(" ") ? 1 : 0);
    const end = i + 1 < matches.length ? matches[i + 1].index : line.length;
    const segment = line.slice(start, end).trim();
    if (segment) parts.push(segment);
  }
  return parts;
}

/**
 * Parse raw OCR / PDF text into structured MCQ objects without inventing missing data.
 */
export function parseMCQsFromText(rawText, options = {}) {
  const defaultLanguage = options.defaultLanguage || "English";
  const defaultSubject = options.defaultSubject || "Child Development & Pedagogy";

  const normalizedInput = String(rawText || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\u00a0/g, " ");

  const { map: answerKeyMap, bodyText } = extractAnswerKeyMap(normalizedInput);

  const rawLines = bodyText.split("\n");
  const lines = [];
  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const splitParts = splitInlineOptions(trimmed);
    lines.push(...splitParts);
  }

  // Regexes for question starts, option starts, inline answers, explanations
  const questionStartRegex =
    /^(?:(?:Q\.?|Ques\.?|Question|প্রশ্ন|প্র\.?|प्रश्न|प्र\.?)\s*([0-9০-৯०-९]{1,3})\s*[\.\)\-:।]?|(?:\(?([0-9০-৯०-९]{1,3})[\.\)])\s+)(.*)$/i;
  const optionStartRegex =
    /^(?:\(([A-Da-d1-4কখগঘअसदब])\)|([A-Da-d1-4কখগঘअसदब])[\.\)\:])\s*(.+)$/;
  const answerLineRegex =
    /^(?:ans(?:wer)?|correct\s*ans(?:wer)?|key|উত্তর|সঠিক\s*উত্তর|उत्तर|सही\s*उत्तर)\s*[:\.\-\s]+\(?([A-Da-d1-4কখগঘअसदब])\)?(?:[\.\)\s]*(.*))?$/i;
  const explanationLineRegex =
    /^(?:exp(?:lanation)?|sol(?:ution)?|ব্যাখ্যা|ব্যখ্যা|व्याख्या|हल)\s*[:\.\-\s]+(.+)$/i;

  const blocks = [];
  let current = null;
  let lastTarget = null; // 'question' | 'option' | 'explanation'
  let lastOptionIdx = -1;

  const finalizeCurrent = () => {
    if (!current) return;
    const qText = current.questionLines.join(" ").replace(/\s+/g, " ").trim();
    const opts = current.options.map((o) =>
      o.join(" ").replace(/\s+/g, " ").trim()
    );

    if (qText) {
      let correctAnswer = current.correctAnswer;
      if (correctAnswer < 0 && current.questionNumber && answerKeyMap.has(current.questionNumber)) {
        correctAnswer = answerKeyMap.get(current.questionNumber);
      }

      const detectedLang =
        options.forceLanguage && ["English", "Hindi", "Bengali"].includes(options.forceLanguage)
          ? options.forceLanguage
          : detectLanguage(`${qText} ${opts.join(" ")}`, defaultLanguage);

      blocks.push({
        sourceNumber: current.questionNumber,
        question: qText,
        options: [
          opts[0] || "",
          opts[1] || "",
          opts[2] || "",
          opts[3] || ""
        ],
        correctAnswer:
          correctAnswer >= 0 && correctAnswer <= 3 ? correctAnswer : -1,
        explanation: current.explanationLines
          .join(" ")
          .replace(/\s+/g, " ")
          .trim(),
        language: detectedLang,
        subject: defaultSubject,
        difficulty: "Medium",
        isVerified: correctAnswer >= 0 && correctAnswer <= 3,
        needsReview:
          correctAnswer < 0 ||
          opts.filter(Boolean).length < 4
      });
    }
    current = null;
    lastTarget = null;
    lastOptionIdx = -1;
  };

  for (const line of lines) {
    // Check answer line first inside an active block
    if (current) {
      const ansMatch = line.match(answerLineRegex);
      if (ansMatch) {
        const mapped = mapAnswerTokenToIndex(ansMatch[1]);
        if (mapped >= 0) {
          current.correctAnswer = mapped;
        }
        if (ansMatch[2] && ansMatch[2].trim()) {
          current.explanationLines.push(ansMatch[2].trim());
          lastTarget = "explanation";
        }
        continue;
      }

      const expMatch = line.match(explanationLineRegex);
      if (expMatch) {
        current.explanationLines.push(expMatch[1].trim());
        lastTarget = "explanation";
        continue;
      }

      const optMatch = line.match(optionStartRegex);
      if (optMatch) {
        const token = optMatch[1] || optMatch[2];
        // Avoid misclassifying a numbered question (1. / 2. / 3.) as an option if we already have all 4 options
        const idx = mapAnswerTokenToIndex(token);
        const isNumericOption = /^[1-4]$/.test(token);
        const alreadyHasFourOpts =
          current.options.filter((arr) => arr.length > 0).length === 4;

        if (idx >= 0 && (!isNumericOption || !alreadyHasFourOpts)) {
          current.options[idx].push(optMatch[3].trim());
          lastTarget = "option";
          lastOptionIdx = idx;
          continue;
        }
      }
    }

    const qMatch = line.match(questionStartRegex);
    if (qMatch) {
      const qNumStr = toAsciiDigits(qMatch[1] || qMatch[2]);
      const qNum = Number(qNumStr);
      const remainder = (qMatch[3] || "").trim();

      // Guard against treating "(1) Option..." as Question 1 when current block has 0 options yet and numeric < 5?
      // Only treat as new question if no current block OR current block already has >= 2 options OR explicit Q/Question/প্রশ্ন/प्रश्न prefix
      const hasExplicitPrefix = /^(?:Q|Ques|Question|প্রশ্ন|প্র|प्रश्न|प्र)/i.test(line);
      const currentHasOptions =
        current && current.options.filter((arr) => arr.length > 0).length >= 2;

      if (!current || hasExplicitPrefix || currentHasOptions || qNum > 4) {
        finalizeCurrent();
        current = {
          questionNumber: Number.isFinite(qNum) ? qNum : null,
          questionLines: remainder ? [remainder] : [],
          options: [[], [], [], []],
          correctAnswer: -1,
          explanationLines: []
        };
        lastTarget = "question";
        continue;
      }
    }

    // Fallback continuation line
    if (current) {
      if (lastTarget === "option" && lastOptionIdx >= 0) {
        current.options[lastOptionIdx].push(line);
      } else if (lastTarget === "explanation") {
        current.explanationLines.push(line);
      } else {
        current.questionLines.push(line);
      }
    }
  }

  finalizeCurrent();

  // Deduplicate inside the same scan batch
  const seen = new Set();
  const uniqueQuestions = [];
  for (const item of blocks) {
    const key = item.question.toLowerCase().replace(/\s+/g, " ").trim();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueQuestions.push(item);
    }
  }

  return uniqueQuestions;
}
