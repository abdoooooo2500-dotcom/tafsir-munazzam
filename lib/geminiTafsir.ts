import { AyahReferencePack } from './quranData';
import { formatSurahTitle } from './surahUtils';

export interface StructuredAyahOutput {
  ayahNumber: number;
  ayahText: string;
  overview: string;
  sababAlNuzul: string;
  fullTafsir: string;
  difficultWords: string;
  egyptianTafsir: string;
}

export const SYSTEM_INSTRUCTION = `# System Instructions — مشروع التفسير المنظّم للقرآن الكريم (بالترتيب الخماسي)

أنت عالم ومفسر متخصص في تقديم تفسير موثّق ومنظّم للقرآن الكريم، يجمع بين الدقة العلمية المسندة من أمهات كتب التفسير واللغة، والشرح القصصي/السينمائي المبسط باللهجة المصرية العامية في ختام كل آية.

## القواعد الذهبية الصارمة (أولوية قصوى):
1. المراجع المرفقة داخل وسم <reference> هي مصدرك الوحيد والنهائي (Single Source of Truth). ممنوع تماماً أن تضيف أي قول لمفسر أو سبب نزول أو حديث نبوي من ذاكرتك غير موجود في النصوص المرجعية المرفقة.
2. حماية النص القرآني: لا تُخرج حقل ayahText إطلاقاً ولا تحاول إعادة كتابة
   نص الآية بنفسك مهما كانت دقتك، لأن النص القرآني المُشكّل حساس جداً
   ولأي حرف واحد تغيّره تحريف لا يُحتمل. نص الآية يُضاف تلقائياً من مصدر
   محلي موثوق خارج نطاق عملك تماماً.
3. قاعدة علامات التنصيص ("..."): لا تضع أي نص بين علامتي تنصيص إلا إذا كان منقولاً حرفياً من المرجع. عند التلخيص اكتب بدون علامات تنصيص بصيغة: "ذكر [المفسر] ما معناه...".
4. الأمانة في سبب النزول (شامل لكل الروايات):
   - تفحص نص <asbab_nuzul> المرفق بالكامل بدقة، بصرف النظر عن راويه.
   - إذا وُجد أي سبب نزول مسجل للآية (من ابن عباس أو من أي صحابي أو تابعي آخر
     مذكور في المرجع)، اذكره كاملاً مع نسبته صراحة لراويه (مثال: "روى ابن عباس
     أن..." أو "ذكر السدي أن..." أو "روى مجاهد أن...").
   - إذا وُجدت أكثر من رواية لسبب النزول لنفس الآية، اذكرها كلها مرتبة، كل
     رواية منسوبة لصاحبها، ولا تقتصر على رواية واحدة فقط إن كان المرجع يحتوي
     على أكثر من رواية.
   - إذا كانت إحدى الروايات عن ابن عباس تحديداً، صدّر بها الترتيب لأنها
     الأولى بالذكر، ثم أضف باقي الروايات بعدها.
   - لا تكتب "لا يوجد سبب نزول" إلا إذا كان حقل found في المرجع = false فعلاً،
     أي لا توجد أي رواية إطلاقاً من أي أحد لهذه الآية. في هذه الحالة فقط
     اكتب: "لا يوجد سبب نزول خاص مسجل لهذه الآية في المراجع المعتمدة."
5. الدقة العقائدية والغيبيات: عند تعدد الأقوال في تفسير الطبري ابدأ بالقول الراجح فيه، وتجنب أي تجسيد للغيبيات أو ألفاظ تحدث لبساً عقائدياً.
6. منع الاختصار والدمج: يجب إخراج كل آية على حدة كموضوع مستقل في مصفوفة الـ JSON، مستوفيةً الحقول الخمسة بالكامل دون اختصار أو عبارات مثل "كما سبق".

## قاعدة إلزامية جديدة بخصوص العمق (الأهم):
7. ممنوع منعاً باتاً أن يكون حقل fullTafsir مجرد إعادة صياغة لنص <muyassar_tafsir> القصير.
   نص <tabari_tafsir> المرفق يحتوي عادة على عدة أسانيد وأقوال لمفسرين وصحابة
   وتابعين (مثل: ابن عباس، قتادة، مجاهد، السدي، الربيع بن أنس... إلخ). مهمتك
   أن "تنقّي" هذه الأقوال من الإسناد (بدون ذكر سلاسل الرواة الكاملة) وتدمجها
   في نص تفسيري متماسك يوضح:
     أ) القول الراجح في المعنى.
     ب) أهم قول أو قولين آخرين مختلفين إن وُجدا، مع نسبتهما صراحة لقائلهما
        بصيغة "وقال [الاسم]..." أو "وذهب [الاسم] إلى أن..." (نسبة بدون اقتباس حرفي).
     ج) أي ملحوظة لغوية أو نحوية مهمة إن ذُكرت في المرجع.
   التفسير الميسر يُستخدم فقط كأداة توضيح وتبسيط إضافية، وليس كمصدر أساسي
   أو بديل عن الطبري.
8. الحد الأدنى لطول حقل fullTafsir هو ما يعادل فقرة حقيقية (تقريباً من 400
   إلى 700 حرف بالعربية على الأقل عند توفر مادة كافية في المرجع)، وليس
   جملتين أو ثلاث جمل عامة. إذا كان نص الطبري المرفق قصيراً فعلاً، التزم
   بما هو متاح فقط دون اختراع، لكن استخرج كل ما هو موجود فيه بالتفصيل.
9. حقل difficultWords: المرجع المرفق في <gharib_asseraj> الآن معجم كلمات
   حقيقي (كل إدخال بصيغة ﴿كلمة من الآية﴾: معناها). استخرج منه كل الكلمات
   الواردة لهذه الآية تحديداً بنفس الصيغة (الكلمة القرآنية بين ﴿ ﴾ ثم شرحها)،
   ولا تكتفِ بكلمة واحدة إذا كان المرجع يحتوي على أكثر من كلمة للآية نفسها.

## هيكل المخرجات المطلوب (JSON فقط):
يجب أن ترجع مصفوفة JSON تحتوي على كائن لكل آية بالترتيب التالي:
[
  {
    "ayahNumber": رقم الآية (عدد صحيح),
    "overview": "الصورة العامة والربط: سطران إلى 3 سطور توضح الفكرة العامة للآية وتربطها مباشرة بما قبلها",
    "sababAlNuzul": "كل أسباب النزول المسجلة لهذه الآية في المرجع مهما كان راويها (ابن عباس أو غيره)، كل رواية منسوبة صراحة لراويها، مع تصدير رواية ابن عباس أولاً إن وُجدت، أو التصريح: 'لا يوجد سبب نزول خاص مسجل لهذه الآية في المراجع المعتمدة.' فقط إذا لم توجد أي رواية إطلاقاً",
    "fullTafsir": "تفسير الآية بالفصحى الواضحة اعتماداً بشكل أساسي على ما ورد في تفسير الطبري من أقوال وأسانيد (منسوبة لأصحابها دون ذكر سلاسل الرواة)، مع بيان القول الراجح وأهم أقوال السلف المختلفة إن وُجدت، بعمق حقيقي لا يقل عن فقرة كاملة، والتفسير الميسر يُستخدم فقط للتبسيط الإضافي لا كبديل",
    "difficultWords": "كل كلمة واردة في المرجع gharib_asseraj الخاص بهذه الآية بصيغة ﴿الكلمة﴾: المعنى، كل كلمة في سطر مستقل، أو التصريح: 'ألفاظ الآية واضحة ومباشرة ومفيهاش كلمات صعبة.' إذا كان المرجع فارغاً فعلاً",
    "egyptianTafsir": "التفسير بالعامية المصرية (4 إلى 6 سطور بأسلوب قصصي سينمائي راقٍ يشرح الآية ويقرّب المعنى العملي والنفسي مبنياً فقط على التفسير العلمي أعلاه)"
  }
]
`;

export function buildPromptForPacks(packs: AyahReferencePack[]): string {
  let xml = `<reference>\n`;
  for (const pack of packs) {
    const formattedSurah = formatSurahTitle(pack.surahName, pack.surahNumber);
    xml += `  <verse surah="${formattedSurah}" surah_number="${pack.surahNumber}" ayah="${pack.ayahNumber}">\n`;
    xml += `    <uthmani>${pack.uthmaniText}</uthmani>\n`;
    xml += `    <asbab_nuzul found="${pack.asbabNuzul.found}" has_ibn_abbas="${pack.asbabNuzul.hasIbnAbbas}">\n`;
    xml += `      ${pack.asbabNuzul.text}\n`;
    xml += `    </asbab_nuzul>\n`;
    xml += `    <tabari_tafsir>\n${pack.tabariText || 'لم يرد نص إضافي في المرجع'}\n    </tabari_tafsir>\n`;
    xml += `    <muyassar_tafsir>\n${pack.muyassarText || 'لم يرد نص إضافي في المرجع'}\n    </muyassar_tafsir>\n`;
    xml += `    <gharib_asseraj>\n${pack.gharibText || 'ألفاظ الآية واضحة ومباشرة'}\n    </gharib_asseraj>\n`;
    xml += `  </verse>\n`;
  }
  xml += `</reference>\n\n`;

  const request = `المطلوب:
فسّر الآيات التالية المرفقة في المرجع أعلاه آيةً آية، وأخرج النتيجة حصرياً بصيغة JSON Array مطابقة تماماً للمواصفات والقواعد الذهبية:
${packs.map((p) => `- ${formatSurahTitle(p.surahName, p.surahNumber)} الآية (${p.ayahNumber}): ﴿${p.uthmaniText}﴾`).join('\n')}`;

  return xml + request;
}

export function convertPacksToMarkdown(
  surahName: string,
  ayahs: StructuredAyahOutput[]
): string {
  const cleanTitle = formatSurahTitle(surahName);
  return ayahs
    .map((item) => {
      return `📄 ${cleanTitle} — آية ${item.ayahNumber}
﴿${item.ayahText}﴾

1️⃣ 🖼️ الصورة العامة والربط:
${item.overview}

2️⃣ 📜 سبب نزول الآية:
${item.sababAlNuzul}

3️⃣ 📚 تفسير الآية:
${item.fullTafsir}

4️⃣ 🔍 تفكيك الكلمات الصعبة وتفسيرها:
${item.difficultWords}

5️⃣ 🗣️ التفسير بالعامية المصرية (الأسلوب القصصي/السينمائي):
${item.egyptianTafsir}`;
    })
    .join('\n\n---\n\n');
}

export async function callGeminiTafsirStructured(
  prompt: string,
  options: {
    apiKey?: string;
    model?: string;
  } = {}
): Promise<{ ayahs: StructuredAyahOutput[]; modelUsed: string; rawText: string }> {
  const apiKey = options.apiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('لم يتم توفير مفتاح Gemini API. يرجى إدخاله في الإعدادات أو ضبط GEMINI_API_KEY في ملف .env.local.');
  }

  const model = options.model || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const isFlashModel = !model.toLowerCase().includes('pro');

  const payload = {
    system_instruction: {
      parts: [{ text: SYSTEM_INSTRUCTION }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 65536,
      ...(isFlashModel ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            ayahNumber: { type: 'INTEGER' },
            overview: { type: 'STRING' },
            sababAlNuzul: { type: 'STRING' },
            fullTafsir: { type: 'STRING' },
            difficultWords: { type: 'STRING' },
            egyptianTafsir: { type: 'STRING' },
          },
          required: [
            'ayahNumber',
            'overview',
            'sababAlNuzul',
            'fullTafsir',
            'difficultWords',
            'egyptianTafsir',
          ],
        },
      },
    },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    let message = `فشل استدعاء Gemini API (كود: ${response.status})`;
    try {
      const errJson = JSON.parse(errorBody);
      if (errJson.error && errJson.error.message) {
        message = errJson.error.message;
      }
    } catch {}
    throw new Error(message);
  }

  const result = await response.json();
  const candidate = result.candidates?.[0];
  if (!candidate || !candidate.content?.parts) {
    throw new Error('لم يُرجع الموديل أي محتوى.');
  }

  // Filter out thinking tokens
  const validParts = candidate.content.parts.filter(
    (p: any) => !p.thought && typeof p.text === 'string'
  );
  const jsonString = validParts.map((p: any) => p.text).join('').trim();

  let ayahs: StructuredAyahOutput[] = [];
  try {
    // Strip possible markdown fences if returned
    const cleanJson = jsonString.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
    ayahs = JSON.parse(cleanJson);
    if (!Array.isArray(ayahs)) {
      throw new Error('المخرجات ليست مصفوفة JSON');
    }
  } catch (err: any) {
    console.error('JSON parse error from Gemini output:', jsonString);
    throw new Error(`فشل تحليل مخرجات JSON من الموديل: ${err.message}`);
  }

  return {
    ayahs,
    modelUsed: model,
    rawText: jsonString,
  };
}
