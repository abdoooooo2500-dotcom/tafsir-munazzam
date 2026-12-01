import fs from 'node:fs';
import path from 'node:path';

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export { cleanSurahBare, formatSurahTitle } from './surahUtils';

export interface AyahUthmani {
  number: number;
  text: string;
  numberInSurah: number;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean | object;
}

export interface AsbabItem {
  surah: number;
  ayah: number;
  occasions: string[];
  has_ibn_abbas: boolean;
  sources: string[];
}

const dataDir = path.join(process.cwd(), 'data');
const tafsirDir = path.join(dataDir, 'tafsir');
const quranDir = path.join(dataDir, 'quran');

try {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(tafsirDir)) fs.mkdirSync(tafsirDir, { recursive: true });
  if (!fs.existsSync(quranDir)) fs.mkdirSync(quranDir, { recursive: true });
} catch {}

// 1. Get list of 114 Surahs
export async function getSurahs(): Promise<SurahMeta[]> {
  const localFile = path.join(dataDir, 'surahs.json');
  if (fs.existsSync(localFile)) {
    try {
      const content = fs.readFileSync(localFile, 'utf-8');
      return JSON.parse(content);
    } catch {
      // fallback to network
    }
  }

  const res = await fetch('https://api.alquran.cloud/v1/surah');
  const json = await res.json();
  if (json.code === 200 && Array.isArray(json.data)) {
    try {
      fs.writeFileSync(localFile, JSON.stringify(json.data, null, 2), 'utf-8');
    } catch {}
    return json.data;
  }
  throw new Error('Failed to fetch surah list');
}

// 2. Get Quran Uthmani for a Surah
export async function getSurahUthmani(surahNumber: number): Promise<AyahUthmani[]> {
  const localFile = path.join(quranDir, `${surahNumber}.json`);
  if (fs.existsSync(localFile)) {
    try {
      const content = fs.readFileSync(localFile, 'utf-8');
      return JSON.parse(content);
    } catch {}
  }

  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`;
  const res = await fetch(url);
  const json = await res.json();
  if (json.code === 200 && json.data && Array.isArray(json.data.ayahs)) {
    const ayahs = json.data.ayahs;
    try {
      fs.writeFileSync(localFile, JSON.stringify(ayahs, null, 2), 'utf-8');
    } catch {}
    return ayahs;
  }
  throw new Error(`Failed to fetch uthmani text for surah ${surahNumber}`);
}

// 3. Get Quran text for a Page
export async function getPageUthmani(pageNumber: number): Promise<{
  pageNumber: number;
  ayahs: (AyahUthmani & { surahNumber: number; surahName: string })[];
}> {
  const url = `https://api.alquran.cloud/v1/page/${pageNumber}/quran-uthmani`;
  const res = await fetch(url);
  const json = await res.json();
  if (json.code === 200 && json.data && Array.isArray(json.data.ayahs)) {
    const ayahs = json.data.ayahs.map((a: any) => ({
      number: a.number,
      text: a.text,
      numberInSurah: a.numberInSurah,
      juz: a.juz,
      manzil: a.manzil,
      page: a.page,
      ruku: a.ruku,
      hizbQuarter: a.hizbQuarter,
      sajda: a.sajda,
      surahNumber: a.surah.number,
      surahName: a.surah.name,
    }));
    return { pageNumber, ayahs };
  }
  throw new Error(`Failed to fetch page ${pageNumber}`);
}

// 4. Get Tafsir Book (Tabari, Muyassar, Gharib)
const BOOK_SLUGS: Record<string, string> = {
  tabari: 'ar-tafsir-al-tabari',
  muyassar: 'ar-tafsir-muyassar',
  gharib: 'al-muyassar-fi-al-gharib',
};

export async function getTafsir(
  bookKey: 'tabari' | 'muyassar' | 'gharib',
  surahNumber: number
): Promise<{ text: string }[]> {
  const bookDir = path.join(tafsirDir, bookKey);
  try {
    if (!fs.existsSync(bookDir)) fs.mkdirSync(bookDir, { recursive: true });
  } catch {}

  const localFile = path.join(bookDir, `${surahNumber}.json`);
  if (fs.existsSync(localFile)) {
    try {
      const content = fs.readFileSync(localFile, 'utf-8');
      return JSON.parse(content);
    } catch {}
  }

  const slug = BOOK_SLUGS[bookKey];
  const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${slug}/${surahNumber}.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} when fetching ${bookKey} for surah ${surahNumber}`);
  }
  const data = await res.json();
  if (Array.isArray(data)) {
    try {
      fs.writeFileSync(localFile, JSON.stringify(data, null, 2), 'utf-8');
    } catch {}
    return data;
  }
  return [];
}

// 5. Get Asbab al-Nuzul entry
let asbabCache: Record<string, AsbabItem> | null = null;

export function getAsbabNuzul(surahNumber: number, ayahNumber: number): AsbabItem | null {
  if (!asbabCache) {
    const localFile = path.join(dataDir, 'asbab_nuzul.json');
    if (fs.existsSync(localFile)) {
      try {
        asbabCache = JSON.parse(fs.readFileSync(localFile, 'utf-8'));
      } catch {
        asbabCache = {};
      }
    } else {
      asbabCache = {};
    }
  }

  const key = `${surahNumber}:${ayahNumber}`;
  return asbabCache ? asbabCache[key] || null : null;
}

// 6. Assemble complete reference pack for an ayah range
export interface AyahReferencePack {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  uthmaniText: string;
  asbabNuzul: {
    found: boolean;
    hasIbnAbbas: boolean;
    text: string;
    sources: string[];
  };
  tabariText: string;
  muyassarText: string;
  gharibText: string;
}

export async function assembleReferenceRange(
  surahNumber: number,
  startAyah: number,
  endAyah: number
): Promise<AyahReferencePack[]> {
  const surahs = await getSurahs();
  const surahMeta = surahs.find((s) => s.number === surahNumber);
  const surahName = surahMeta ? surahMeta.name : `سورة رقم ${surahNumber}`;

  const uthmaniList = await getSurahUthmani(surahNumber);
  const [tabariList, muyassarList, gharibList] = await Promise.all([
    getTafsir('tabari', surahNumber).catch(() => []),
    getTafsir('muyassar', surahNumber).catch(() => []),
    getTafsir('gharib', surahNumber).catch(() => []),
  ]);

  const packs: AyahReferencePack[] = [];

  for (let a = startAyah; a <= endAyah; a++) {
    const uthmaniItem = uthmaniList.find((x) => x.numberInSurah === a);
    const uthmaniText = uthmaniItem ? uthmaniItem.text : '';

    const tabariItem = tabariList[a - 1];
    const muyassarItem = muyassarList[a - 1];
    const gharibItem = gharibList[a - 1];

    const asbabItem = getAsbabNuzul(surahNumber, a);

    let asbabData = {
      found: false,
      hasIbnAbbas: false,
      text: 'لا يوجد سبب نزول خاص مروي عن ابن عباس في المراجع المعتمدة لهذه الآية.',
      sources: ['أسباب النزول للواحدي', 'الصحيح المسند للوادعي', 'جامع البيان للطبري'],
    };

    if (asbabItem && asbabItem.occasions && asbabItem.occasions.length > 0) {
      asbabData = {
        found: true,
        hasIbnAbbas: asbabItem.has_ibn_abbas,
        text: asbabItem.occasions.join('\n---\n'),
        sources: asbabItem.sources,
      };
    }

    packs.push({
      surahNumber,
      surahName,
      ayahNumber: a,
      uthmaniText,
      asbabNuzul: asbabData,
      tabariText: tabariItem ? tabariItem.text : '',
      muyassarText: muyassarItem ? muyassarItem.text : '',
      gharibText: gharibItem ? gharibItem.text : '',
    });
  }

  return packs;
}
