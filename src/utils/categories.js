export const CORE_CATEGORIES = [
  "Health",
  "Education",
  "Environment",
  "Technology",
  "Community",
  "Arts",
];

const CANONICAL_CATEGORY_MAP = new Map(
  [...CORE_CATEGORIES, "Other"].map((name) => [name.toLowerCase(), name])
);

export function normalizeCategory(raw) {
  const key = String(raw || "").trim().toLowerCase();
  return CANONICAL_CATEGORY_MAP.get(key) || "Other";
}

