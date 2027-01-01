// Text sanitization utility
export const sanitizeText = (text: string, fieldName: string = 'text'): { isValid: boolean; cleanedText: string; error?: string } => {
  if (!text) return { isValid: true, cleanedText: text };
  
  let cleaned = text;
  
  // Check for URLs
  if (/https?:\/\/|www\./i.test(cleaned)) {
    return { isValid: false, cleanedText: '', error: `${fieldName} cannot contain URLs` };
  }
  
  // Check for email addresses
  if (/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/.test(cleaned)) {
    return { isValid: false, cleanedText: '', error: `${fieldName} cannot contain email addresses` };
  }
  
  // Check for repeated words (spam pattern)
  if (/(\b\w+\b)(\s*\1){3,}/i.test(cleaned)) {
    return { isValid: false, cleanedText: '', error: `${fieldName} contains spam-like content` };
  }
  
  // Basic profanity filter
  const profanityList = ['fuck', 'shit', 'damn', 'ass', 'bitch', 'crap', 'hell', 'bastard', 
                          'asshole', 'dick', 'cock', 'pussy', 'cunt', 'whore', 'slut', 'fag',
                          'nigger', 'nigga', 'retard', 'rape'];
  
  const words = cleaned.toLowerCase().split(/[\s,.!?]+/);
  for (const word of words) {
    if (profanityList.includes(word)) {
      return { 
        isValid: false, 
        cleanedText: '', 
        error: 'Please keep your report professional and family-friendly. Vulgar language is not allowed.' 
      };
    }
  }
  
  // Check leetspeak variations
  const normalized = cleaned
    .replace(/@/g, 'a')
    .replace(/3/g, 'e')
    .replace(/1/g, 'i')
    .replace(/0/g, 'o')
    .replace(/\$/g, 's')
    .toLowerCase();
  
  const normalizedWords = normalized.split(/[\s,.!?]+/);
  for (const word of normalizedWords) {
    if (profanityList.includes(word)) {
      return { 
        isValid: false, 
        cleanedText: '', 
        error: 'Please keep your report professional and family-friendly. Vulgar language is not allowed.' 
      };
    }
  }
  
  // Remove special characters (keep basic punctuation)
  cleaned = cleaned.replace(/[^a-zA-Z0-9 .,!?'-]/g, '');
  
  // Limit consecutive special characters
  cleaned = cleaned.replace(/[.,!?'-]{4,}/g, '...');
  
  // Fix ALL CAPS (if more than 70% of letters are uppercase and length > 10, convert to sentence case)
  const letters = cleaned.replace(/[^a-zA-Z]/g, '');
  if (letters.length > 10) {
    const uppercase = cleaned.replace(/[^A-Z]/g, '').length;
    const ratio = uppercase / letters.length;
    if (ratio > 0.7) {
      cleaned = cleaned.toLowerCase();
      cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }
  }
  
  // Remove excessive spaces (but don't trim yet - allow typing with spaces)
  cleaned = cleaned.replace(/\s{2,}/g, ' ');
  
  return { isValid: true, cleanedText: cleaned };
};

// Light normalization for lake names
export const normalizeLakeName = (name: string): string => {
  return name
    .trim()
    .replace(/\s+/g, ' ') // Remove double spaces
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()) // Title Case
    .join(' ');
};
