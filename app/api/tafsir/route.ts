import { NextRequest, NextResponse } from 'next/server';
import { assembleReferenceRange, formatSurahTitle } from '@/lib/quranData';
import {
  buildPromptForPacks,
  callGeminiTafsirStructured,
  convertPacksToMarkdown,
} from '@/lib/geminiTafsir';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { surah, startAyah, endAyah, apiKey, model } = body;

    const surahNum = Number(surah);
    if (!surahNum || isNaN(surahNum) || surahNum < 1 || surahNum > 114) {
      return NextResponse.json({ error: 'يرجى تحديد رقم سورة صالح (1-114)' }, { status: 400 });
    }

    const start = Math.max(1, Number(startAyah) || 1);
    const end = Math.max(start, Number(endAyah) || start);

    // Limit maximum verses per single call to 10 for reliability
    if (end - start + 1 > 10) {
      return NextResponse.json(
        { error: 'الحد الأقصى لكل دفعة هو 10 آيات لضمان اكتمال الشرح بدون اختصار' },
        { status: 400 }
      );
    }

    // 1. Gather references
    const packs = await assembleReferenceRange(surahNum, start, end);

    // 2. Build prompt
    const prompt = buildPromptForPacks(packs);

    // 3. Call Gemini with Structured JSON Output
    const result = await callGeminiTafsirStructured(prompt, {
      apiKey: apiKey?.trim() || undefined,
      model: model?.trim() || undefined,
    });

    // دمج نص الآية الأصلي الموثوق من الـ packs المحلية بدلاً من ثقة
    // إخراج Gemini، لمنع أي تحريف محتمل في الحروف أو التشكيل
    const mergedAyahs = result.ayahs.map((item) => {
      const pack = packs.find((p) => p.ayahNumber === item.ayahNumber);
      return {
        ...item,
        ayahText: pack ? pack.uthmaniText : item.ayahText,
      };
    });
    result.ayahs = mergedAyahs;

    const surahCleanName = formatSurahTitle(packs[0]?.surahName || '', surahNum);
    const markdown = convertPacksToMarkdown(surahCleanName, result.ayahs);

    return NextResponse.json({
      success: true,
      ayahs: result.ayahs,
      text: markdown,
      model: result.modelUsed,
      range: { surah: surahNum, startAyah: start, endAyah: end },
      versesCount: result.ayahs.length,
      surahName: surahCleanName,
    });
  } catch (error: any) {
    console.error('Tafsir API Error:', error);
    return NextResponse.json(
      {
        error: error.message || 'حدث خطأ غير متوقع أثناء معالجة التفسير',
      },
      { status: 500 }
    );
  }
}
