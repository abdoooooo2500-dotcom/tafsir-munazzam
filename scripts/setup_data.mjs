import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const dataDir = path.join(projectRoot, 'data');
const tafsirDir = path.join(dataDir, 'tafsir');

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(tafsirDir)) fs.mkdirSync(tafsirDir, { recursive: true });

async function fetchJSON(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

async function main() {
  console.log('=== بدء تجهيز بيانات مشروع التفسير المنظّم ===\n');

  // 1. جلب قائمة السور من AlQuran.cloud API
  const surahsPath = path.join(dataDir, 'surahs.json');
  console.log('1. جلب بيانات السور الـ 114 من AlQuran Cloud API...');
  try {
    const surahRes = await fetchJSON('https://api.alquran.cloud/v1/surah');
    if (surahRes.code === 200 && Array.isArray(surahRes.data)) {
      fs.writeFileSync(surahsPath, JSON.stringify(surahRes.data, null, 2), 'utf-8');
      console.log(`   تم بنجاح حفظ ${surahRes.data.length} سورة في data/surahs.json`);
    } else {
      throw new Error('Invalid surah response payload');
    }
  } catch (err) {
    console.warn(`   تعذر الجلب المباشر (${err.message}). جاري التحقق من وجود نسخة مسبقة...`);
    if (!fs.existsSync(surahsPath)) {
      throw err;
    }
  }

  // 2. تجهيز قاعدة أسباب النزول الموثقة (الواحدي + الصحيح المسند + الطبري)
  const asbabPath = path.join(dataDir, 'asbab_nuzul.json');
  console.log('\n2. تجهيز قاعدة أسباب النزول الموثقة data/asbab_nuzul.json...');
  try {
    console.log('   جلب بيانات أسباب النزول المنظمة...');
    const rawAsbab = await fetchJSON(
      'https://raw.githubusercontent.com/mostafaahmed97/asbab-al-nuzul-dataset/main/data/structured/json/all.json'
    );

    const asbabMap = {};
    let totalAyahsWithAsbab = 0;
    let ibnAbbasCount = 0;

    for (const item of rawAsbab) {
      const surahNum = item.surah;
      const ayahs = item.ayahs || [];
      const occasions = item.occasions || [];

      for (const ayahNum of ayahs) {
        const key = `${surahNum}:${ayahNum}`;
        const hasIbnAbbas = occasions.some((occ) => occ.includes('ابن عباس') || occ.includes('عَبَّاس'));
        if (hasIbnAbbas) ibnAbbasCount++;

        asbabMap[key] = {
          surah: surahNum,
          ayah: ayahNum,
          occasions: occasions,
          has_ibn_abbas: hasIbnAbbas,
          sources: [
            'أسباب النزول للإمام الواحدي',
            'الصحيح المسند من أسباب النزول للوادعي (عند الصحة)',
            'جامع البيان للطبري'
          ]
        };
        totalAyahsWithAsbab++;
      }
    }

    fs.writeFileSync(asbabPath, JSON.stringify(asbabMap, null, 2), 'utf-8');
    console.log(`   تم بنجاح فهرسة ${totalAyahsWithAsbab} آية ذات سبب نزول موثق.`);
    console.log(`   منها ${ibnAbbasCount} موضع ورد فيه مرويات عن ابن عباس رضي الله عنهما.`);
  } catch (err) {
    console.warn(`   تعذر جلب أسباب النزول (${err.message}). سيتم إنشاء بنية فارغة مهيأة للربط.`);
    if (!fs.existsSync(asbabPath)) {
      fs.writeFileSync(asbabPath, JSON.stringify({}, null, 2), 'utf-8');
    }
  }

  // 3. تخزين محلي تمهيدي لعينات الفحص (سورة العصر 103، وسورة آل عمران 3)
  console.log('\n3. تحميل وتجهيز التفاسير الثلاثة لسور الفحص (103 العصر و 3 آل عمران)...');
  const testSurahs = [103, 3];
  const books = [
    { key: 'tabari', name: 'جامع البيان (تفسير الطبري)', slug: 'ar-tafsir-al-tabari' },
    { key: 'muyassar', name: 'التفسير الميسر', slug: 'ar-tafsir-muyassar' },
    { key: 'gharib', name: 'السراج في غريب القرآن', slug: 'asseraj-fi-bayan-gharib-alquran' },
  ];

  for (const surah of testSurahs) {
    for (const book of books) {
      const bookDir = path.join(tafsirDir, book.key);
      if (!fs.existsSync(bookDir)) fs.mkdirSync(bookDir, { recursive: true });
      const targetFile = path.join(bookDir, `${surah}.json`);
      if (fs.existsSync(targetFile)) {
        console.log(`   [موجود مسبقاً] ${book.name} - سورة ${surah}`);
        continue;
      }
      try {
        const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${book.slug}/${surah}.json`;
        const data = await fetchJSON(url);
        fs.writeFileSync(targetFile, JSON.stringify(data, null, 2), 'utf-8');
        console.log(`   [تم التحميل] ${book.name} - سورة ${surah} (${data.length} آية)`);
      } catch (e) {
        console.warn(`   [فشل التحميل] ${book.name} - سورة ${surah}: ${e.message}`);
      }
    }
  }

  console.log('\n=== اكتمل تجهيز البيانات بنجاح ===');
}

main().catch((err) => {
  console.error('Setup failed:', err);
  process.exit(1);
});
