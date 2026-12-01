export function cleanSurahBare(rawName: string): string {
  if (!rawName) return '';
  return rawName
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/^(سُورَةُ|سُورَة|سورة)\s*/g, '')
    .trim();
}

export function formatSurahTitle(rawName: string, surahNumber?: number): string {
  if (!rawName) return surahNumber ? `سورة ${surahNumber}` : 'سورة';
  const bare = cleanSurahBare(rawName);
  return `سورة ${bare}`;
}
