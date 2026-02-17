export interface TextModerationResult {
  hasProhibitedContent: boolean;
  categories: Array<"insult" | "profanity" | "racism">;
  matches: string[];
}

const INSULT_PATTERNS = [
  /\bidiota\b/i,
  /\bestupid[oa]s?\b/i,
  /\bimbecil(?:es)?\b/i,
  /\bsubnormal(?:es)?\b/i,
];

const PROFANITY_PATTERNS = [
  /\bputa?s?\b/i,
  /\bmierda\b/i,
  /\bcoño\b/i,
  /\bjoder\b/i,
  /\bcabr[oó]n(?:es)?\b/i,
];

const RACISM_PATTERNS = [
  /\bracista\b/i,
  /\bxen[oó]fob[oa]s?\b/i,
  /\bsupremac[íi]a\s+blanca\b/i,
  /\bodio\s+racial\b/i,
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function findMatches(text: string, patterns: RegExp[]): string[] {
  const matches = new Set<string>();
  patterns.forEach((pattern) => {
    const result = text.match(pattern);
    if (result?.[0]) {
      matches.add(result[0]);
    }
  });
  return Array.from(matches);
}

export function analyzeTextModeration(input: string): TextModerationResult {
  const normalizedText = normalizeText(input);
  const categories: TextModerationResult["categories"] = [];
  const matches: string[] = [];

  const insultMatches = findMatches(normalizedText, INSULT_PATTERNS);
  const profanityMatches = findMatches(normalizedText, PROFANITY_PATTERNS);
  const racismMatches = findMatches(normalizedText, RACISM_PATTERNS);

  if (insultMatches.length > 0) {
    categories.push("insult");
    matches.push(...insultMatches);
  }
  if (profanityMatches.length > 0) {
    categories.push("profanity");
    matches.push(...profanityMatches);
  }
  if (racismMatches.length > 0) {
    categories.push("racism");
    matches.push(...racismMatches);
  }

  return {
    hasProhibitedContent: categories.length > 0,
    categories,
    matches: Array.from(new Set(matches)),
  };
}
