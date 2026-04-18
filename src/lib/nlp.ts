import { SENTIMENT_LEXICON, GEO_DICTIONARY } from './constants';

export const processTextForOSINT = (text: string | null | undefined) => {
  if (!text) return { sentiment: 0, coords: null, matchedLocation: null };
  const lower = text.toLowerCase();
  
  let score = 0;
  SENTIMENT_LEXICON.negative.forEach(word => { if (lower.includes(word)) score -= 0.5; });
  SENTIMENT_LEXICON.positive.forEach(word => { if (lower.includes(word)) score += 0.5; });
  score = Math.max(-1, Math.min(1, score));

  let coords: [number, number] | null = null;
  let matchedLocation: string | null = null;
  
  for (const [location, coordinates] of Object.entries(GEO_DICTIONARY)) {
    const regex = new RegExp(`\\b${location}\\b`, 'i');
    if (regex.test(lower)) {
      coords = coordinates;
      matchedLocation = location.toUpperCase();
      break; 
    }
  }

  const isMilitary = /tcg|tatbikat|frigate|navy|warship|destroyer|submarine|учения|эсминцы|gemi|donanma|denizalp|fleet|admiral|corvette/i.test(text);

  return { sentiment: score, coords, matchedLocation, isMilitary };
};

export const safeString = (val: any): string => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') return String(val.title || val.name || val.text || val.id || JSON.stringify(val));
  return String(val);
};
