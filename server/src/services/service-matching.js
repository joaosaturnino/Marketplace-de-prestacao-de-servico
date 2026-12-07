export const SERVICE_TITLE_SIMILARITY_THRESHOLD = 0.8;

function normalizeTitle(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function levenshteinDistance(left, right) {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const substitutionCost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + substitutionCost
      );
    }
    previous = current;
  }

  return previous[right.length];
}

function tokenSimilarity(left, right) {
  const leftTokens = left.split(' ').filter(Boolean);
  const rightTokens = right.split(' ').filter(Boolean);
  if (!leftTokens.length || !rightTokens.length) return 0;

  const sharedTokens = new Set(leftTokens.filter((token) => rightTokens.includes(token)));
  return (2 * sharedTokens.size) / (leftTokens.length + rightTokens.length);
}

export function serviceTitleSimilarity(leftTitle, rightTitle) {
  const left = normalizeTitle(leftTitle);
  const right = normalizeTitle(rightTitle);
  if (!left || !right) return 0;
  if (left === right) return 1;

  const characterSimilarity = 1 - (levenshteinDistance(left, right) / Math.max(left.length, right.length));
  return Math.max(characterSimilarity, tokenSimilarity(left, right));
}

export function areServiceTitlesSimilar(leftTitle, rightTitle, threshold = SERVICE_TITLE_SIMILARITY_THRESHOLD) {
  return serviceTitleSimilarity(leftTitle, rightTitle) >= threshold;
}
