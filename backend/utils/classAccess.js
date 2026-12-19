export const VALID_STUDENT_CLASSES = ["Class 11", "Class 12"];
export const VALID_CONTENT_CLASSES = ["Class 11", "Class 12", "All"];

/**
 * Normalizes student class inputs ("11", "Class 11", "12", "Class 12").
 * Returns null if invalid.
 */
export function normalizeStudentClass(value) {
  const raw = String(value || "")
    .trim()
    .toLowerCase();
  if (raw === "11" || raw === "class 11" || raw === "xi") return "Class 11";
  if (raw === "12" || raw === "class 12" || raw === "xii") return "Class 12";
  return null;
}

/**
 * Normalizes content classLevel ("Class 11", "Class 12", or "All").
 */
export function normalizeContentClass(value, fallback = "All") {
  const raw = String(value || "")
    .trim()
    .toLowerCase();
  if (raw === "11" || raw === "class 11" || raw === "xi") return "Class 11";
  if (raw === "12" || raw === "class 12" || raw === "xii") return "Class 12";
  if (raw === "all" || raw === "both") return "All";
  return fallback;
}

/**
 * Mongo filter allowing items tagged for the student's class or shared ("All" / legacy null).
 */
export function buildStudentClassFilter(studentClass) {
  return { $in: [studentClass, "All", null] };
}

/**
 * Checks whether a student in `studentClass` can access content tagged `contentClass`.
 */
export function canStudentAccessClass(studentClass, contentClass) {
  const normalizedStudent = normalizeStudentClass(studentClass);
  if (!normalizedStudent) return false;
  if (!contentClass || contentClass === "All") return true;
  return normalizedStudent === contentClass;
}
