const blockedWords = new Set([
  'fuck', 'shit', 'damn', 'ass', 'bitch', 'crap', 'hell', 'bastard',
  'asshole', 'dick', 'cock', 'pussy', 'cunt', 'whore', 'slut', 'fag',
  'nigger', 'nigga', 'retard', 'rape', 'kys',
]);

const hasBlockedWord = (text: string) =>
  text.toLowerCase().split(/[ ,.!?"/()&+:\r\n\t]+/).some((word) => blockedWords.has(word));

/**
 * Returns a message when text cannot be sent, or '' when it can. It never changes the text: removing a
 * character turned "1/2 inch" into "12 inch". The API does the cleaning, in ContentValidator.cs.
 */
export function textProblem(text: string, fieldName: string): string {
  if (/https?:\/\/|www\./i.test(text)) return `${fieldName} cannot contain web addresses.`;
  if (/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(text)) return `${fieldName} cannot contain email addresses.`;
  if (/(\b\w+\b)(\s*\1){3,}/i.test(text)) return `${fieldName} repeats the same word too often.`;
  if (/(.)\1{10,}/.test(text)) return `${fieldName} repeats the same character too often.`;
  if (/\$\s*\d+|\d+\s*(?:dollars|USD)\b/i.test(text)) return `${fieldName} cannot contain prices.`;
  if (/\b(?:buy\s+(?:now|cheap)|click\s+here|subscribe|discount|for\s+sale|limited\s+offer|kill\s+yourself|visit\s+(?:my|our)\s+(?:site|website|page|shop|store))\b/i.test(text)) {
    return `${fieldName} reads like spam. Please describe the ice only.`;
  }
  const unmasked = text
    .replace(/@/g, 'a').replace(/3/g, 'e').replace(/1/g, 'i').replace(/0/g, 'o').replace(/\$/g, 's');
  if (hasBlockedWord(text) || hasBlockedWord(unmasked)) return 'Please keep your report family-friendly.';
  return '';
}

// Light normalization for lake names
export const normalizeLakeName = (name: string): string => {
  return name
    .trim()
    .replace(/\s+/g, ' ') // Remove double spaces
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()) // Title Case
    .join(' ');
};
